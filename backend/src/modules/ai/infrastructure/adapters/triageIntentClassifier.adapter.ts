import { GoogleGenAI, Type } from "@google/genai";
import {
    ITriageIntentClassifier,
    TriageClassificationResult,
    TriageIntent,
} from "../../domain/adapters/ITriageIntentClassifier";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { TRIAGE_SYSTEM_INSTRUCTION, buildTriageUserPrompt } from "../../application/prompts";

export class TriageIntentClassifier implements ITriageIntentClassifier {
    private readonly _client: GoogleGenAI;
    private readonly _model: string;

    constructor(apiKey?: string, model?: string) {
        const key = apiKey || envConfig.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Gemini API key is not configured for Triage Classifier", "INTERNAL");
        }
        this._client = new GoogleGenAI({ apiKey: key });
        this._model = model || envConfig.GEMINI_MODEL || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    }

    async classify(userPrompt: string, history: AiChatMessage[] = []): Promise<TriageClassificationResult> {
        try {
            const contents: any[] = [];
            for (const msg of history.slice(-6)) {
                contents.push({
                    role: msg.role === "model" ? "model" : "user",
                    parts: [{ text: msg.content }],
                });
            }

            contents.push({
                role: "user",
                parts: [{ text: buildTriageUserPrompt(userPrompt) }],
            });

            const response = await this._client.models.generateContent({
                model: this._model,
                contents,
                config: {
                    systemInstruction: TRIAGE_SYSTEM_INSTRUCTION,
                    responseMimeType: "application/json",
                    responseJsonSchema: {
                        type: Type.OBJECT,
                        properties: {
                            intent: {
                                type: Type.STRING,
                                enum: ["QUOTATION_COMPARISON", "SUPPORT_TICKET", "GENERAL_QUERY"],
                            },
                        },
                        required: ["intent"],
                    },
                },
            });

            const text = response.text || "{}";
            const parsed = JSON.parse(text);
            const raw = String(parsed.intent || "").trim().toUpperCase();

            let intent: TriageIntent = "GENERAL_QUERY";
            if (raw === "QUOTATION_COMPARISON") {
                intent = "QUOTATION_COMPARISON";
            } else if (raw === "SUPPORT_TICKET") {
                intent = "SUPPORT_TICKET";
            } else {
                intent = "GENERAL_QUERY";
            }

            return { intent };
        } catch (error) {
            if (error instanceof ApplicationError) {
                throw error;
            }
            return { intent: "GENERAL_QUERY" };
        }
    }
}
