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

export class GeminiAgentAdapter implements IAgentAdapter {
    private readonly _client: GoogleGenAI;
    private readonly _primaryModel: string;
    private readonly _fallbackModel: string;

    constructor(apiKey?: string, primaryModel?: string, fallbackModel?: string) {
        const key = apiKey || envConfig.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Gemini API key is not configured for Agent", "INTERNAL");
        }
        this._client = new GoogleGenAI({ apiKey: key });
        this._primaryModel = primaryModel || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
        this._fallbackModel = fallbackModel || process.env.GEMINI_FALLBACK_MODEL || "gemini-3.1-flash-lite";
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
                    const callName = call.name || "";
                    const tool = toolMap.get(callName);
                    const parsedArgs = (call.args as Record<string, unknown>) || {};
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
            const cleanContent = typeof msg.content === "string" ? msg.content.trim() : "";
            if (!cleanContent) continue;
            contents.push({
                role: msg.role === "model" ? "model" : "user",
                parts: [{ text: cleanContent }],
            });
        }

        contents.push({
            role: "user",
            parts: [{ text: userPrompt }],
        });

        const executeGeneration = async (model: string) => {
            return await this._client.models.generateContent({
                model,
                contents,
                config: {
                    systemInstruction: context?.role === "PROVIDER"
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
                const isUnavailable = errStatus === 503 || errStatus === 404 || (err instanceof Error && err.message.includes("503"));
                if (isUnavailable && this._primaryModel !== this._fallbackModel) {
                    logger.warn(
                        { primary: this._primaryModel, fallback: this._fallbackModel },
                        "Gemini primary model unavailable, switching to fallback"
                    );
                    response = await executeGeneration(this._fallbackModel);
                } else {
                    throw err;
                }
            }

            let finalText = response.text || "";
            const glitchIndex = finalText.search(/(?:\n|^)\s*(?:Please let\s*(?:\.{2,}|\…|\*)|(?:\.{3,}|\…|\?)\s*\(Note:|\(Note:|\(Oops|Which\s*\?\s*Which|Apologies|Oops|Sorry|I’m sorry|I'm sorry)/i);
            if (glitchIndex > 0) {
                finalText = finalText.slice(0, glitchIndex).trim();
            }
            finalText = finalText.replace(/(?:(?:\.{3,}|\…|\?)\s*){2,}.*$/is, "").trim();
            finalText = finalText.replace(/\[\s*$/g, "").trim();
            finalText = finalText.replace(/Which\s*\?\s*Which(?:\s+the)?\s*\?\s*$/i, "").trim();

            return {
                content: finalText,
                toolCalls: executedToolCalls.length > 0 ? executedToolCalls : undefined,
            };
        } catch (error: unknown) {
            if ((error as { status?: number })?.status === 429 || (error instanceof Error && error.message.includes("429"))) {
                return {
                    content: "The AI assistant is receiving a high volume of requests right now. Please wait a moment and try again.",
                    toolCalls: executedToolCalls.length > 0 ? executedToolCalls : undefined,
                };
            }

            if (error instanceof ApplicationError) {
                throw error;
            }

            const rawMsg = error instanceof Error ? error.message : "AI generation failed";
            throw new ApplicationError("AI_GENERATION_FAILED", rawMsg, "INTERNAL");
        }
    }
}
