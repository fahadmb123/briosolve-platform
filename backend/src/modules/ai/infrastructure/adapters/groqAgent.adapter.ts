import Groq from "groq-sdk";
import type { ChatCompletionMessageParam, ChatCompletionTool, ChatCompletionToolChoiceOption } from "groq-sdk/resources/chat/completions";
import { z } from "zod";
import { IAgentAdapter, AgentResponse, AgentToolCallRecord } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { logger } from "../../../../shared/logger/logger";
import { AGENT_SYSTEM_INSTRUCTION } from "../../application/prompts";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class GroqAgentAdapter implements IAgentAdapter {
    private readonly _client: Groq;
    private readonly _primaryModel: string;
    private readonly _fallbackModel: string;

    constructor(apiKey?: string, primaryModel?: string, fallbackModel?: string) {
        const key = apiKey || envConfig.GROQ_API_KEY || process.env.GROQ_API_KEY;
        if (!key) {
            throw new ApplicationError(ERROR_CODES.MISSING_AI_CONFIG, ERROR_MESSAGES.AI.GROQ_API_KEY_IS_NOT_CONFIGURED, ERROR_KINDS.INTERNAL);
        }
        this._client = new Groq({ apiKey: key });
        this._primaryModel = primaryModel || envConfig.GROQ_MODEL || process.env.GROQ_MODEL || INFRASTRUCTURE_CONSTANTS.AI.QWEN_QWEN3_8_27B;
        this._fallbackModel = fallbackModel || envConfig.GROQ_FALLBACK_MODEL || process.env.GROQ_FALLBACK_MODEL || INFRASTRUCTURE_CONSTANTS.AI.OPENAI_GPT_OSS_20B;
    }

    async chat(userPrompt: string, history: AiChatMessage[], tools: IAgentTool[], context?: ToolExecutionContext): Promise<AgentResponse> {
        const toolMap = new Map<string, IAgentTool>();
        const groqTools = tools.map((tool) => {
            toolMap.set(tool.name, tool);
            const rawParams = tool.parameters as Record<string, unknown>;
            const schemaObj = typeof (rawParams as { safeParse?: unknown })?.safeParse === "function"
                ? (z.toJSONSchema(rawParams as unknown as z.ZodType) as Record<string, unknown>)
                : rawParams;
            const { $schema, ...parameters } = schemaObj;
            return {
                type: INFRASTRUCTURE_CONSTANTS.AI.FUNCTION,
                function: {
                    name: tool.name,
                    description: tool.description,
                    parameters,
                },
            };
        });

        const messages: ChatCompletionMessageParam[] = [
            {
                role: INFRASTRUCTURE_CONSTANTS.AI.SYSTEM,
                content: AGENT_SYSTEM_INSTRUCTION,
            },
        ];

        for (const msg of history) {
            const cleanContent = typeof msg.content === "string" ? msg.content.trim() : INFRASTRUCTURE_CONSTANTS.AI.EMPTY;
            if (!cleanContent) continue;
            messages.push({
                role: msg.role === INFRASTRUCTURE_CONSTANTS.AI.MODEL ? INFRASTRUCTURE_CONSTANTS.AI.ASSISTANT : INFRASTRUCTURE_CONSTANTS.AI.USER,
                content: cleanContent.length > 500 ? cleanContent.slice(0, 500) + INFRASTRUCTURE_CONSTANTS.AI.STR_ : cleanContent,
            });
        }

        messages.push({
            role: INFRASTRUCTURE_CONSTANTS.AI.USER,
            content: userPrompt,
        });

        const executedToolCalls: AgentToolCallRecord[] = [];
        let finalText: string = INFRASTRUCTURE_CONSTANTS.AI.EMPTY;
        const maxTurns = 5;
        const modelState = { current: this._primaryModel };

        const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

        const parseRetryDelayMs = (err: unknown): number => {
            const errObj = err as { headers?: { get?: (k: string) => string | null; [k: string]: unknown } };
            try {
                const headerVal = errObj?.headers?.get
                    ? errObj.headers.get(INFRASTRUCTURE_CONSTANTS.AI.X_RATELIMIT_RESET_TOKENS) || errObj.headers.get(INFRASTRUCTURE_CONSTANTS.AI.RETRY_AFTER)
                    : errObj?.headers?.[INFRASTRUCTURE_CONSTANTS.AI.X_RATELIMIT_RESET_TOKENS] || errObj?.headers?.[INFRASTRUCTURE_CONSTANTS.AI.RETRY_AFTER];
                if (typeof headerVal === "string") {
                    const secMatch = headerVal.match(/([\d.]+)\s*s/i);
                    if (secMatch) {
                        return Math.ceil(parseFloat(secMatch[1]) * 1000) + 500;
                    }
                    const num = parseFloat(headerVal);
                    if (!isNaN(num) && num > 0) {
                        return Math.ceil(num * 1000) + 500;
                    }
                }
            } catch {
            }
            return 3000;
        };

        const createChatCompletion = async (params: {
            messages: ChatCompletionMessageParam[];
            tools?: ChatCompletionTool[];
            tool_choice?: ChatCompletionToolChoiceOption;
        }) => {
            let attempts = 0;
            const maxAttempts = 3;
            while (attempts < maxAttempts) {
                try {
                    return await this._client.chat.completions.create({
                        model: modelState.current,
                        messages: params.messages,
                        tools: params.tools,
                        tool_choice: params.tool_choice,
                        temperature: 0.3,
                        max_tokens: 1024,
                        top_p: 0.9,
                    });
                } catch (error: unknown) {
                    attempts++;
                    const isRateLimit = (error as { status?: number })?.status === 429 || (error instanceof Error && error.message.includes(INFRASTRUCTURE_CONSTANTS.AI.STR_429));
                    if (isRateLimit && attempts < maxAttempts) {
                        const delayMs = parseRetryDelayMs(error);
                        logger.warn(
                            { model: modelState.current, attempt: attempts, delayMs },
                            INFRASTRUCTURE_CONSTANTS.AI.GROQ_RATE_LIMIT_REACHED_429_PAUSING_FOR_TOKEN_RE
                        );
                        await sleep(delayMs);
                        if (modelState.current !== this._fallbackModel && attempts >= 2) {
                            modelState.current = this._fallbackModel;
                        }
                        continue;
                    }
                    throw error;
                }
            }
            throw new ApplicationError(ERROR_CODES.AI_RATE_LIMIT, ERROR_MESSAGES.AI.THE_AI_ASSISTANT_IS_RECEIVING_A_HIGH_VOLUME_OF_R, ERROR_KINDS.RATE_LIMIT);
        };

        try {
            for (let turn = 0; turn < maxTurns; turn++) {
                const isFirstTurn = turn === 0;
                const toolsForTurn = isFirstTurn && groqTools.length > 0 ? groqTools : undefined;
                const toolChoiceForTurn = isFirstTurn && groqTools.length > 0 ? INFRASTRUCTURE_CONSTANTS.AI.AUTO : undefined;

                const response = await createChatCompletion({
                    messages,
                    tools: toolsForTurn,
                    tool_choice: toolChoiceForTurn,
                });

                const choice = response.choices?.[0];
                const message = choice?.message;
                if (!message) break;

                const hasToolCalls =
                    choice.finish_reason === INFRASTRUCTURE_CONSTANTS.AI.TOOL_CALLS ||
                    (message.tool_calls && message.tool_calls.length > 0);

                if (hasToolCalls && message.tool_calls && message.tool_calls.length > 0) {
                    messages.push({
                        role: INFRASTRUCTURE_CONSTANTS.AI.ASSISTANT,
                        content: message.content || null,
                        tool_calls: message.tool_calls,
                    });

                    for (const call of message.tool_calls) {
                        const tool = toolMap.get(call.function.name);
                        let parsedArgs: Record<string, unknown> = {};
                        try {
                            parsedArgs = JSON.parse(call.function.arguments || INFRASTRUCTURE_CONSTANTS.AI.STR__2);
                        } catch {
                            parsedArgs = {};
                        }

                        let result: unknown = null;
                        if (tool) {
                            try {
                                result = await tool.execute(parsedArgs, context || { userId: INFRASTRUCTURE_CONSTANTS.AI.EMPTY });
                            } catch (err) {
                                result = {
                                    error: err instanceof Error ? err.message : INFRASTRUCTURE_CONSTANTS.AI.TOOL_EXECUTION_FAILED,
                                };
                            }
                        } else {
                            result = {
                                error: `Tool ${call.function.name} not found`,
                            };
                        }

                        executedToolCalls.push({
                            name: call.function.name,
                            args: parsedArgs,
                            result,
                        });

                        messages.push({
                            role: INFRASTRUCTURE_CONSTANTS.AI.TOOL,
                            tool_call_id: call.id,
                            content: typeof result === "string" ? result : JSON.stringify(result),
                        });
                    }

                    continue;
                }

                finalText = message.content || INFRASTRUCTURE_CONSTANTS.AI.EMPTY;
                const glitchIndex = finalText.search(/(?:\n|^)\s*(?:Please let\s*(?:\.{2,}|\…|\*)|(?:\.{3,}|\…|\?)\s*\(Note:|\(Note:|\(Oops|Which\s*\?\s*Which|Apologies|Oops|Sorry|I’m sorry|I'm sorry)/i);
                if (glitchIndex > 0) {
                    finalText = finalText.slice(0, glitchIndex).trim();
                }
                finalText = finalText.replace(/(?:(?:\.{3,}|\…|\?)\s*){2,}.*$/is, INFRASTRUCTURE_CONSTANTS.AI.EMPTY).trim();
                finalText = finalText.replace(/\[\s*$/g, INFRASTRUCTURE_CONSTANTS.AI.EMPTY).trim();
                finalText = finalText.replace(/Which\s*\?\s*Which(?:\s+the)?\s*\?\s*$/i, INFRASTRUCTURE_CONSTANTS.AI.EMPTY).trim();
                break;
            }

            return {
                content: finalText,
                toolCalls: executedToolCalls.length > 0 ? executedToolCalls : undefined,
            };
        } catch (error: unknown) {
            if ((error as { status?: number })?.status === 429 || (error instanceof Error && error.message.includes(INFRASTRUCTURE_CONSTANTS.AI.STR_429))) {
                return {
                    content: INFRASTRUCTURE_CONSTANTS.AI.THE_AI_ASSISTANT_IS_RECEIVING_A_HIGH_VOLUME_OF_R,
                    toolCalls: executedToolCalls.length > 0 ? executedToolCalls : undefined,
                };
            }

            if (error instanceof ApplicationError) {
                throw error;
            }

            const rawMsg = error instanceof Error ? error.message : INFRASTRUCTURE_CONSTANTS.AI.AI_GENERATION_FAILED;
            throw new ApplicationError(ERROR_CODES.AI_GENERATION_FAILED, rawMsg, ERROR_KINDS.INTERNAL);
        }
    }
}
