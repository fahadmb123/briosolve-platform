import Groq from "groq-sdk";
import {
    ITriageIntentClassifier,
    TriageClassificationResult,
    TriageIntent,
} from "../../domain/adapters/ITriageIntentClassifier";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { logger } from "../../../../shared/logger/logger";
import { TRIAGE_SYSTEM_INSTRUCTION, buildTriageUserPrompt } from "../../application/prompts";

export class GroqIntentClassifier implements ITriageIntentClassifier {
    private readonly _client: Groq;
    private readonly _primaryModel: string;
    private readonly _fallbackModel: string;

    constructor(apiKey?: string, primaryModel?: string, fallbackModel?: string) {
        const key = apiKey || envConfig.GROQ_API_KEY || process.env.GROQ_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Groq API key is not configured for Triage Classifier", "INTERNAL");
        }
        this._client = new Groq({ apiKey: key });
        this._primaryModel = primaryModel || envConfig.GROQ_MODEL || process.env.GROQ_MODEL || "openai/gpt-oss-120b";
        this._fallbackModel = fallbackModel || envConfig.GROQ_FALLBACK_MODEL || process.env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-20b";
    }

    async classify(userPrompt: string, history: AiChatMessage[] = []): Promise<TriageClassificationResult> {
        try {
            const lastModelMsg = [...history].reverse().find((m) => m.role === "model")?.content || "";
            const isQuotationSelection =
                /compare\s+(?:the\s+)?quotations|compare\s+(?:the\s+)?quotes|compare\s+bids/i.test(lastModelMsg) &&
                (/^(?:service\s*request|option|#)?\s*\d+$/i.test(userPrompt.trim()) || /^(?:service\s*request|booking)\s*#?\d+/i.test(userPrompt.trim()));

            if (isQuotationSelection) {
                return { intent: "QUOTATION_COMPARISON" };
            }

            const messages: any[] = [
                {
                    role: "system",
                    content: `${TRIAGE_SYSTEM_INSTRUCTION}\nYou must output a JSON object with an "intent" field set to "UNSAFE_OR_MALICIOUS", "QUOTATION_COMPARISON", "SUPPORT_TICKET", or "GENERAL_QUERY".`,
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

            let response: Groq.Chat.ChatCompletion;
            try {
                response = await this._client.chat.completions.create({
                    model: this._primaryModel,
                    messages,
                    response_format: { type: "json_object" },
                });
            } catch (error: any) {
                if (error?.status === 429) {
                    logger.warn(
                        { primaryModel: this._primaryModel, fallbackModel: this._fallbackModel },
                        "Groq triage classifier rate limited (429), switching to fallback model"
                    );
                    response = await this._client.chat.completions.create({
                        model: this._fallbackModel,
                        messages,
                        response_format: { type: "json_object" },
                    });
                } else {
                    throw error;
                }
            }

            const text = response.choices?.[0]?.message?.content || "{}";
            const parsed = JSON.parse(text);
            const raw = String(parsed.intent || "").trim().toUpperCase();

            let intent: TriageIntent = "GENERAL_QUERY";
            if (raw === "UNSAFE_OR_MALICIOUS") {
                intent = "UNSAFE_OR_MALICIOUS";
            } else if (raw === "QUOTATION_COMPARISON") {
                intent = "QUOTATION_COMPARISON";
            } else if (raw === "SUPPORT_TICKET") {
                const lower = userPrompt.toLowerCase();
                const isMarketplaceEntity =
                    lower.includes("service request") ||
                    lower.includes("service-request") ||
                    lower.includes("service_request") ||
                    lower.includes("my request") ||
                    lower.includes("my requests") ||
                    lower.includes("requests") ||
                    /^\s*#?\d+\s*$/.test(userPrompt) ||
                    /^(service\s*request|booking)\s*#?\d+/i.test(userPrompt);

                if (isMarketplaceEntity) {
                    intent = "GENERAL_QUERY";
                } else {
                    intent = "SUPPORT_TICKET";
                }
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