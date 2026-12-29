import Groq from "groq-sdk";
import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions";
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
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class GroqIntentClassifier implements ITriageIntentClassifier {
    private readonly _client: Groq;
    private readonly _primaryModel: string;
    private readonly _fallbackModel: string;

    constructor(apiKey?: string, primaryModel?: string, fallbackModel?: string) {
        const key = apiKey || envConfig.GROQ_API_KEY || process.env.GROQ_API_KEY;
        if (!key) {
            throw new ApplicationError(ERROR_CODES.MISSING_AI_CONFIG, ERROR_MESSAGES.AI.GROQ_API_KEY_IS_NOT_CONFIGURED_FOR_TRIAGE_CLASSI, ERROR_KINDS.INTERNAL);
        }
        this._client = new Groq({ apiKey: key });
        this._primaryModel = primaryModel || envConfig.GROQ_MODEL || process.env.GROQ_MODEL || INFRASTRUCTURE_CONSTANTS.AI.QWEN_QWEN3_8_27B;
        this._fallbackModel = fallbackModel || envConfig.GROQ_FALLBACK_MODEL || process.env.GROQ_FALLBACK_MODEL || INFRASTRUCTURE_CONSTANTS.AI.OPENAI_GPT_OSS_20B;
    }

    async classify(userPrompt: string, history: AiChatMessage[] = []): Promise<TriageClassificationResult> {
        try {
            const messages: ChatCompletionMessageParam[] = [
                {
                    role: INFRASTRUCTURE_CONSTANTS.AI.SYSTEM,
                    content: `${TRIAGE_SYSTEM_INSTRUCTION}\nYou must output a JSON object with an "intent" field set to "UNSAFE_OR_MALICIOUS", "QUOTATION_COMPARISON", "SUPPORT_TICKET", or "GENERAL_QUERY".`,
                },
            ];

            for (const msg of history.slice(-4)) {
                const cleanContent = typeof msg.content === "string" ? msg.content.trim() : INFRASTRUCTURE_CONSTANTS.AI.EMPTY;
                if (!cleanContent) continue;
                messages.push({
                    role: msg.role === INFRASTRUCTURE_CONSTANTS.AI.MODEL ? INFRASTRUCTURE_CONSTANTS.AI.ASSISTANT : INFRASTRUCTURE_CONSTANTS.AI.USER,
                    content: cleanContent.length > 300 ? cleanContent.slice(0, 300) : cleanContent,
                });
            }

            messages.push({
                role: INFRASTRUCTURE_CONSTANTS.AI.USER,
                content: buildTriageUserPrompt(userPrompt),
            });

            let response: Groq.Chat.ChatCompletion;
            try {
                response = await this._client.chat.completions.create({
                    model: this._primaryModel,
                    messages,
                    response_format: { type: INFRASTRUCTURE_CONSTANTS.AI.JSON_OBJECT },
                });
            } catch (error: unknown) {
                const errObj = error as { status?: number };
            if (errObj?.status === 429) {
                    logger.warn(
                        { primaryModel: this._primaryModel },
                        INFRASTRUCTURE_CONSTANTS.AI.GROQ_TRIAGE_CLASSIFIER_RATE_LIMITED_429_DEFAULTI
                    );
                    return { intent: INFRASTRUCTURE_CONSTANTS.AI.GENERAL_QUERY };
                }
                throw error;
            }

            const text = response.choices?.[0]?.message?.content || INFRASTRUCTURE_CONSTANTS.AI.STR__2;
            const parsed = JSON.parse(text);
            const raw = String(parsed.intent || INFRASTRUCTURE_CONSTANTS.AI.EMPTY).trim().toUpperCase();

            let intent: TriageIntent = INFRASTRUCTURE_CONSTANTS.AI.GENERAL_QUERY;
            if (raw === INFRASTRUCTURE_CONSTANTS.AI.UNSAFE_OR_MALICIOUS) {
                intent = INFRASTRUCTURE_CONSTANTS.AI.UNSAFE_OR_MALICIOUS;
            } else if (raw === INFRASTRUCTURE_CONSTANTS.AI.SUPPORT_TICKET) {
                intent = INFRASTRUCTURE_CONSTANTS.AI.SUPPORT_TICKET;
            } else if (raw === INFRASTRUCTURE_CONSTANTS.AI.QUOTATION_COMPARISON) {
                intent = INFRASTRUCTURE_CONSTANTS.AI.QUOTATION_COMPARISON;
            } else {
                intent = INFRASTRUCTURE_CONSTANTS.AI.GENERAL_QUERY;
            }

            return { intent };
        } catch (error) {
            logger.warn({ error }, INFRASTRUCTURE_CONSTANTS.AI.FAILED_TO_CLASSIFY_USER_INTENT_VIA_GROQ_DEFAULTI);
            return { intent: INFRASTRUCTURE_CONSTANTS.AI.GENERAL_QUERY };
        }
    }
}
