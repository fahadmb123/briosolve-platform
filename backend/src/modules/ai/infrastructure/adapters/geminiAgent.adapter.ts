import {
    CallableTool,
    FunctionCall,
    FunctionCallingConfigMode,
    FunctionDeclaration,
    GoogleGenAI,
    Part,
} from "@google/genai";
import { z } from "zod";
import { IAgentAdapter, AgentResponse, AgentToolCallRecord } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { logger } from "../../../../shared/logger/logger";
import { AGENT_SYSTEM_INSTRUCTION, PROVIDER_AGENT_SYSTEM_INSTRUCTION } from "../../application/prompts";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class GeminiAgentAdapter implements IAgentAdapter {
    private readonly _client: GoogleGenAI;
    private readonly _primaryModel: string;
    private readonly _fallbackModel: string;

    constructor(apiKey?: string, primaryModel?: string, fallbackModel?: string) {
        const key = apiKey || envConfig.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
        if (!key) {
            throw new ApplicationError(ERROR_CODES.MISSING_AI_CONFIG, ERROR_MESSAGES.AI.GEMINI_API_KEY_IS_NOT_CONFIGURED_FOR_AGENT, ERROR_KINDS.INTERNAL);
        }
        this._client = new GoogleGenAI({ apiKey: key });
        this._primaryModel = primaryModel || process.env.GEMINI_MODEL || INFRASTRUCTURE_CONSTANTS.AI.GEMINI_3_5_FLASH_LITE;
        this._fallbackModel = fallbackModel || process.env.GEMINI_FALLBACK_MODEL || INFRASTRUCTURE_CONSTANTS.AI.GEMINI_3_1_FLASH_LITE;
    }

    async chat(userPrompt: string, history: AiChatMessage[], tools: IAgentTool[], context?: ToolExecutionContext): Promise<AgentResponse> {
        const toolMap = new Map<string, IAgentTool>();
        const executedToolCalls: AgentToolCallRecord[] = [];

        const functionDeclarations: FunctionDeclaration[] = tools.map((tool) => {
            toolMap.set(tool.name, tool);
            const rawParams = tool.parameters as Record<string, unknown>;
            const schemaObj = typeof (rawParams as { safeParse?: unknown })?.safeParse === "function"
                ? (z.toJSONSchema(rawParams as unknown as z.ZodType) as Record<string, unknown>)
                : rawParams;
            const { $schema, ...parameters } = schemaObj;
            return {
                name: tool.name,
                description: tool.description,
                parameters: parameters as never,
            };
        });

        const callableTool: CallableTool = {
            tool: async () => ({
                functionDeclarations,
            }),
            callTool: async (params: FunctionCall[]): Promise<Part[]> => {
                const parts: Part[] = [];
                for (const call of params) {
                    const callName = call.name || INFRASTRUCTURE_CONSTANTS.AI.EMPTY;
                    const tool = toolMap.get(callName);
                    const parsedArgs = (call.args as Record<string, unknown>) || {};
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
                            error: `Tool ${callName} not found`,
                        };
                    }

                    executedToolCalls.push({
                        name: callName,
                        args: parsedArgs,
                        result,
                    });

                    parts.push({
                        functionResponse: {
                            name: callName,
                            id: call.id,
                            response: typeof result === "object" && result !== null
                                ? (result as Record<string, unknown>)
                                : { output: result },
                        },
                    });
                }
                return parts;
            },
        };

        const contents: Array<Record<string, unknown>> = [];
        for (const msg of history) {
            const cleanContent = typeof msg.content === "string" ? msg.content.trim() : INFRASTRUCTURE_CONSTANTS.AI.EMPTY;
            if (!cleanContent) continue;
            contents.push({
                role: msg.role === INFRASTRUCTURE_CONSTANTS.AI.MODEL ? INFRASTRUCTURE_CONSTANTS.AI.MODEL : INFRASTRUCTURE_CONSTANTS.AI.USER,
                parts: [{ text: cleanContent }],
            });
        }

        contents.push({
            role: INFRASTRUCTURE_CONSTANTS.AI.USER,
            parts: [{ text: userPrompt }],
        });

        const executeGeneration = async (model: string) => {
            return await this._client.models.generateContent({
                model,
                contents,
                config: {
                    systemInstruction: context?.role === USER_ROLES.PROVIDER
                        ? PROVIDER_AGENT_SYSTEM_INSTRUCTION
                        : AGENT_SYSTEM_INSTRUCTION,
                    tools: functionDeclarations.length > 0 ? [callableTool] : undefined,
                    toolConfig: functionDeclarations.length > 0 ? {
                        functionCallingConfig: {
                            mode: FunctionCallingConfigMode.AUTO,
                        },
                    } : undefined,
                },
            });
        };

        try {
            let response: Awaited<ReturnType<typeof executeGeneration>>;
            try {
                response = await executeGeneration(this._primaryModel);
            } catch (err: unknown) {
                const errStatus = (err as { status?: number })?.status;
                const isUnavailable = errStatus === 503 || errStatus === 404 || (err instanceof Error && err.message.includes(INFRASTRUCTURE_CONSTANTS.AI.STR_503));
                if (isUnavailable && this._primaryModel !== this._fallbackModel) {
                    logger.warn(
                        { primary: this._primaryModel, fallback: this._fallbackModel },
                        INFRASTRUCTURE_CONSTANTS.AI.GEMINI_PRIMARY_MODEL_UNAVAILABLE_SWITCHING_TO_FA
                    );
                    response = await executeGeneration(this._fallbackModel);
                } else {
                    throw err;
                }
            }

            let finalText = response.text || INFRASTRUCTURE_CONSTANTS.AI.EMPTY;
            const glitchIndex = finalText.search(/(?:\n|^)\s*(?:Please let\s*(?:\.{2,}|\…|\*)|(?:\.{3,}|\…|\?)\s*\(Note:|\(Note:|\(Oops|Which\s*\?\s*Which|Apologies|Oops|Sorry|I’m sorry|I'm sorry)/i);
            if (glitchIndex > 0) {
                finalText = finalText.slice(0, glitchIndex).trim();
            }
            finalText = finalText.replace(/(?:(?:\.{3,}|\…|\?)\s*){2,}.*$/is, INFRASTRUCTURE_CONSTANTS.AI.EMPTY).trim();
            finalText = finalText.replace(/\[\s*$/g, INFRASTRUCTURE_CONSTANTS.AI.EMPTY).trim();
            finalText = finalText.replace(/Which\s*\?\s*Which(?:\s+the)?\s*\?\s*$/i, INFRASTRUCTURE_CONSTANTS.AI.EMPTY).trim();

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
