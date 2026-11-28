import Groq from "groq-sdk";
import { z } from "zod";
import { IAgentAdapter, AgentResponse, AgentToolCallRecord } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { logger } from "../../../../shared/logger/logger";
import { AGENT_SYSTEM_INSTRUCTION } from "../../application/prompts";

export class GroqAgentAdapter implements IAgentAdapter {
    private readonly _client: Groq;
    private readonly _primaryModel: string;
    private readonly _fallbackModel: string;

    constructor(apiKey?: string, primaryModel?: string, fallbackModel?: string) {
        const key = apiKey || envConfig.GROQ_API_KEY || process.env.GROQ_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Groq API key is not configured", "INTERNAL");
        }
        this._client = new Groq({ apiKey: key });
        this._primaryModel = primaryModel || envConfig.GROQ_MODEL || process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
        this._fallbackModel = fallbackModel || envConfig.GROQ_FALLBACK_MODEL || process.env.GROQ_FALLBACK_MODEL || "llama-3.1-8b-instant";
    }

    async chat(userPrompt: string, history: AiChatMessage[], tools: IAgentTool[], context?: ToolExecutionContext): Promise<AgentResponse> {
        const toolMap = new Map<string, IAgentTool>();
        const groqTools = tools.map((tool) => {
            toolMap.set(tool.name, tool);
            const rawParams = tool.parameters as Record<string, unknown>;
            const schemaObj = typeof (rawParams as any)?.safeParse === "function"
                ? (z.toJSONSchema(rawParams as any) as Record<string, unknown>)
                : rawParams;
            const { $schema, ...parameters } = schemaObj;
            return {
                type: "function" as const,
                function: {
                    name: tool.name,
                    description: tool.description,
                    parameters,
                },
            };
        });

        const messages: any[] = [
            {
                role: "system",
                content: AGENT_SYSTEM_INSTRUCTION,
            },
        ];

        for (const msg of history) {
            messages.push({
                role: msg.role === "model" ? "assistant" : "user",
                content: msg.content,
            });
        }

        messages.push({
            role: "user",
            content: userPrompt,
        });

        const executedToolCalls: AgentToolCallRecord[] = [];
        let finalText = "";
        const maxTurns = 5;
        const modelState = { current: this._primaryModel };

        const createChatCompletion = async (params: {
            messages: any[];
            tools?: any[];
            tool_choice?: any;
        }) => {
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
            } catch (error: any) {
                if (error?.status === 429 && modelState.current !== this._fallbackModel) {
                    logger.warn(
                        { primaryModel: modelState.current, fallbackModel: this._fallbackModel },
                        "Groq rate limit reached (429), switching to fallback model"
                    );
                    modelState.current = this._fallbackModel;
                    return await this._client.chat.completions.create({
                        model: modelState.current,
                        messages: params.messages,
                        tools: params.tools,
                        tool_choice: params.tool_choice,
                        temperature: 0.3,
                        max_tokens: 1024,
                        top_p: 0.9,
                    });
                }
                throw error;
            }
        };

        try {
            for (let turn = 0; turn < maxTurns; turn++) {
                const response = await createChatCompletion({
                    messages,
                    tools: groqTools.length > 0 ? groqTools : undefined,
                    tool_choice: groqTools.length > 0 ? "auto" : undefined,
                });

                const choice = response.choices?.[0];
                const message = choice?.message;
                if (!message) break;

                const hasToolCalls =
                    choice.finish_reason === "tool_calls" ||
                    (message.tool_calls && message.tool_calls.length > 0);

                if (hasToolCalls && message.tool_calls && message.tool_calls.length > 0) {
                    messages.push({
                        role: "assistant",
                        content: message.content || null,
                        tool_calls: message.tool_calls,
                    });

                    for (const call of message.tool_calls) {
                        const tool = toolMap.get(call.function.name);
                        let parsedArgs: Record<string, unknown> = {};
                        try {
                            parsedArgs = JSON.parse(call.function.arguments || "{}");
                        } catch {
                            parsedArgs = {};
                        }

                        let result: unknown = null;
                        if (tool) {
                            try {
                                result = await tool.execute(parsedArgs, context || { userId: "" });
                            } catch (err) {
                                result = {
                                    error: err instanceof Error ? err.message : "Tool execution failed",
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
                            role: "tool",
                            tool_call_id: call.id,
                            content: typeof result === "string" ? result : JSON.stringify(result),
                        });
                    }

                    continue;
                }

                finalText = message.content || "";
                const glitchIndex = finalText.search(/(?:\n|^)\s*(?:Please let\s*(?:\.{2,}|\…|\*)|(?:\.{3,}|\…|\?)\s*\(Note:|\(Note:|\(Oops|Which\s*\?\s*Which|Apologies|Oops|Sorry|I’m sorry|I'm sorry)/i);
                if (glitchIndex > 0) {
                    finalText = finalText.slice(0, glitchIndex).trim();
                }
                finalText = finalText.replace(/(?:(?:\.{3,}|\…|\?)\s*){2,}.*$/is, "").trim();
                finalText = finalText.replace(/\[\s*$/g, "").trim();
                finalText = finalText.replace(/Which\s*\?\s*Which(?:\s+the)?\s*\?\s*$/i, "").trim();

                if (/^(\d+\.\s+.+)/m.test(finalText) && !/Which\s+(?:request|booking|one|option)/i.test(finalText) && !/full\s+details/i.test(finalText)) {
                    if (/service\s*request|request/i.test(finalText)) {
                        finalText += "\n\nWhich request would you like full details on? (You can reply with the list number or request title)";
                    } else if (/booking/i.test(finalText)) {
                        finalText += "\n\nWhich booking would you like full details on? (You can reply with the booking number or list number)";
                    }
                }
                break;
            }

            return {
                content: finalText,
                toolCalls: executedToolCalls.length > 0 ? executedToolCalls : undefined,
            };
        } catch (error) {
            if (error instanceof ApplicationError) {
                throw error;
            }

            const rawMsg = error instanceof Error ? error.message : "AI generation failed";
            throw new ApplicationError("AI_GENERATION_FAILED", rawMsg, "INTERNAL");
        }
    }
}