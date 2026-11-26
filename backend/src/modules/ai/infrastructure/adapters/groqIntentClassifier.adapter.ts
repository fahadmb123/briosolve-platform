import Groq from "groq-sdk";
import {
    ITriageIntentClassifier,
    TriageClassificationResult,
    TriageIntent,
} from "../../domain/adapters/ITriageIntentClassifier";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { TRIAGE_SYSTEM_INSTRUCTION, buildTriageUserPrompt } from "../../application/prompts";

export class GroqIntentClassifier implements ITriageIntentClassifier {
    private readonly _client: Groq;
    private readonly _model: string;

    constructor(apiKey?: string, model?: string) {
        const key = apiKey || envConfig.GROQ_API_KEY || process.env.GROQ_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Groq API key is not configured for Triage Classifier", "INTERNAL");
        }
        this._client = new Groq({ apiKey: key });
        this._model = model || envConfig.GROQ_MODEL || process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    }

    async classify(userPrompt: string, history: AiChatMessage[] = []): Promise<TriageClassificationResult> {
        try {
            const messages: any[] = [
                {
                    role: "system",
                    content: `${TRIAGE_SYSTEM_INSTRUCTION}\nYou must output a JSON object with an "intent" field set to "QUOTATION_COMPARISON", "SUPPORT_TICKET", or "GENERAL_QUERY".`,
                },
            ];

            for (const msg of history.slice(-6)) {
                messages.push({
                    role: msg.role === "model" ? "assistant" : "user",
                    content: msg.content,
                });
            }

            messages.push({
                role: "user",
                content: buildTriageUserPrompt(userPrompt),
            });

            const response = await this._client.chat.completions.create({
                model: this._model,
                messages,
                response_format: { type: "json_object" },
            });

            const text = response.choices?.[0]?.message?.content || "{}";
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
