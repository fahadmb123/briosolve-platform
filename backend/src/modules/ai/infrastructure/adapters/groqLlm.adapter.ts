import Groq from "groq-sdk";
import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class GroqLlmAdapter implements ILlmAdapter {
    private readonly _client: Groq;
    private readonly _model: string;

    constructor(apiKey?: string, model?: string) {
        const key = apiKey || envConfig.GROQ_API_KEY || process.env.GROQ_API_KEY;
        if (!key) {
            throw new ApplicationError(ERROR_CODES.MISSING_AI_CONFIG, ERROR_MESSAGES.AI.GROQ_API_KEY_IS_NOT_CONFIGURED, ERROR_KINDS.INTERNAL);
        }
        this._client = new Groq({ apiKey: key });
        this._model = model || envConfig.GROQ_MODEL || process.env.GROQ_MODEL || INFRASTRUCTURE_CONSTANTS.AI.QWEN_QWEN3_8_27B;
    }

    private _cleanJsonText(raw: string): string {
        let text = raw.trim();
        if (text.startsWith(INFRASTRUCTURE_CONSTANTS.AI.STR__3)) {
            text = text.replace(new RegExp(INFRASTRUCTURE_CONSTANTS.AI.JSON_S_R_N, INFRASTRUCTURE_CONSTANTS.AI.I), INFRASTRUCTURE_CONSTANTS.AI.EMPTY).replace(new RegExp(INFRASTRUCTURE_CONSTANTS.AI.S_R_N), INFRASTRUCTURE_CONSTANTS.AI.EMPTY).trim();
        }
        return text;
    }

    async generateJsonResponse<T>(systemPrompt: string, userPrompt: string): Promise<T> {
        try {
            const response = await this._client.chat.completions.create({
                model: this._model,
                messages: [
                    { role: INFRASTRUCTURE_CONSTANTS.AI.SYSTEM, content: systemPrompt },
                    { role: INFRASTRUCTURE_CONSTANTS.AI.USER, content: userPrompt },
                ],
                response_format: { type: INFRASTRUCTURE_CONSTANTS.AI.JSON_OBJECT },
            });

            const content = response.choices?.[0]?.message?.content;
            if (!content) {
                throw new ApplicationError(ERROR_CODES.AI_EMPTY_RESPONSE, ERROR_MESSAGES.AI.THE_AI_MODEL_RETURNED_AN_EMPTY_RESPONSE, ERROR_KINDS.INTERNAL);
            }

            const cleaned = this._cleanJsonText(content);
            return JSON.parse(cleaned) as T;
        } catch (error) {
            if (error instanceof ApplicationError) {
                throw error;
            }

            const rawMsg = error instanceof Error ? error.message : INFRASTRUCTURE_CONSTANTS.AI.AI_GENERATION_FAILED;
            throw new ApplicationError(ERROR_CODES.AI_GENERATION_FAILED, rawMsg, ERROR_KINDS.INTERNAL);
        }
    }
}
