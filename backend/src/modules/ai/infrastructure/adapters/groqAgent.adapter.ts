import Groq from "groq-sdk";
import { z } from "zod";
import { IAgentAdapter, AgentResponse, AgentToolCallRecord } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { AGENT_SYSTEM_INSTRUCTION } from "../../application/prompts";

export class GroqAgentAdapter implements IAgentAdapter {
    private readonly _client: Groq;
    private readonly _model: string;

    constructor(apiKey?: string, model?: string) {
        const key = apiKey || envConfig.GROQ_API_KEY || process.env.GROQ_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Groq API key is not configured", "INTERNAL");
        }
        this._client = new Groq({ apiKey: key });
        this._model = model || envConfig.GROQ_MODEL || process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    }

    async chat(userPrompt: string, history: AiChatMessage[], tools: IAgentTool[]): Promise<AgentResponse> {
        const toolMap = new Map<string, IAgentTool>();
        const groqTools = tools.map((tool) => {
            toolMap.set(tool.name, tool);
            const schemaObj = z.toJSONSchema(tool.parameters) as Record<string, unknown>;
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

        try {
            for (let turn = 0; turn < maxTurns; turn++) {
                const response = await this._client.chat.completions.create({
                    model: this._model,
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
                                result = await tool.execute(parsedArgs);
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
