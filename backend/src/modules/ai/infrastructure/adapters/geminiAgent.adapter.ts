import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { IAgentAdapter, AgentResponse, AgentToolCallRecord } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";

const AGENT_SYSTEM_INSTRUCTION = `You are BrioSolve AI Assistant, an expert service marketplace agent.
Help customers understand quotations, evaluate provider bids, understand pricing inclusions/exclusions, and make informed booking decisions.
When a user asks to compare quotes, compare bids, or evaluate providers for a service request, call the "compare_quotations" tool with the serviceRequestId.
Always synthesize tool findings into friendly, objective, and clear advice.`;

export class GeminiAgentAdapter implements IAgentAdapter {
    private readonly _client: GoogleGenAI;
    private readonly _models: string[];

    constructor(apiKey?: string, model?: string) {
        const key = apiKey || envConfig.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Gemini API key is not configured", "INTERNAL");
        }
        this._client = new GoogleGenAI({ apiKey: key });

        const preferred = model || envConfig.GEMINI_MODEL || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
        const fallbackCandidates = [preferred, "gemini-3.5-flash-lite", "gemini-3.5-flash"];
        this._models = Array.from(new Set(fallbackCandidates.filter(Boolean)));
    }

    private _sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    private async _callModelWithFallback(params: {
        contents: any[];
        tools?: any[];
        systemInstruction?: string;
    }): Promise<any> {
        let lastError: unknown = null;

        for (const targetModel of this._models) {
            for (let attempt = 1; attempt <= 2; attempt++) {
                try {
                    const response = await this._client.models.generateContent({
                        model: targetModel,
                        contents: params.contents,
                        config: {
                            systemInstruction: params.systemInstruction,
                            tools: params.tools,
                        },
                    });

                    return response;
                } catch (error) {
                    lastError = error;
                    const errMsg = error instanceof Error ? error.message : String(error);
                    const isRetryable =
                        errMsg.includes("503") ||
                        errMsg.includes("429") ||
                        errMsg.includes("UNAVAILABLE") ||
                        errMsg.includes("high demand");

                    if (isRetryable && attempt < 2) {
                        await this._sleep(1000);
                        continue;
                    }
                    break;
                }
            }
        }

        if (lastError instanceof ApplicationError) {
            throw lastError;
        }

        const rawMsg = lastError instanceof Error ? lastError.message : "AI agent generation failed";
        let friendlyMessage = "The AI agent service is temporarily unavailable. Please try again shortly.";
        if (rawMsg.includes("429") || rawMsg.includes("quota")) {
            friendlyMessage = "AI agent rate limit reached. Please wait a moment and try again.";
        }

        throw new ApplicationError("AI_GENERATION_FAILED", friendlyMessage, "INTERNAL");
    }

    async chat(userPrompt: string, history: AiChatMessage[], tools: IAgentTool[]): Promise<AgentResponse> {
        const toolMap = new Map<string, IAgentTool>();
        const functionDeclarations = tools.map((tool) => {
            toolMap.set(tool.name, tool);
            return {
                name: tool.name,
                description: tool.description,
                parametersJsonSchema: z.toJSONSchema(tool.parameters),
            };
        });

        const contents: any[] = [];
        for (const msg of history) {
            contents.push({
                role: msg.role === "model" ? "model" : "user",
                parts: [{ text: msg.content }],
            });
        }

        contents.push({
            role: "user",
            parts: [{ text: userPrompt }],
        });

        const toolConfig = functionDeclarations.length > 0 ? [{ functionDeclarations }] : undefined;
        const executedToolCalls: AgentToolCallRecord[] = [];
        let finalText = "";
        const maxTurns = 5;

        for (let turn = 0; turn < maxTurns; turn++) {
            const response = await this._callModelWithFallback({
                contents,
                tools: toolConfig,
                systemInstruction: AGENT_SYSTEM_INSTRUCTION,
            });

            const functionCalls = response.functionCalls;
            if (functionCalls && functionCalls.length > 0) {
                const modelParts = response.candidates?.[0]?.content?.parts || [];
                contents.push({
                    role: "model",
                    parts: modelParts,
                });

                const responseParts: any[] = [];
                for (const call of functionCalls) {
                    const tool = toolMap.get(call.name);
                    let result: unknown = null;

                    if (tool) {
                        try {
                            result = await tool.execute(call.args || {});
                        } catch (err) {
                            result = {
                                error: err instanceof Error ? err.message : "Tool execution failed",
                            };
                        }
                    } else {
                        result = {
                            error: `Tool ${call.name} not found`,
                        };
                    }

                    executedToolCalls.push({
                        name: call.name,
                        args: (call.args as Record<string, unknown>) || {},
                        result,
                    });

                    responseParts.push({
                        functionResponse: {
                            name: call.name,
                            response: { output: result },
                        },
                    });
                }

                contents.push({
                    role: "user",
                    parts: responseParts,
                });

                continue;
            }

            finalText = response.text || "";
            break;
        }

        return {
            content: finalText,
            toolCalls: executedToolCalls.length > 0 ? executedToolCalls : undefined,
        };
    }
}
