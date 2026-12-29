import { GoogleGenAI } from "@google/genai";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class GeminiEmbeddingAdapter implements IEmbeddingService {
    private readonly _client: GoogleGenAI;
    private readonly _model: string;

    constructor(apiKey?: string, model?: string) {
        const key = apiKey || envConfig.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
        if (!key) {
            throw new ApplicationError(ERROR_CODES.MISSING_AI_CONFIG, ERROR_MESSAGES.AI.GEMINI_API_KEY_IS_NOT_CONFIGURED_FOR_EMBEDDING_S, ERROR_KINDS.INTERNAL);
        }
        this._client = new GoogleGenAI({ apiKey: key });
        this._model = model || INFRASTRUCTURE_CONSTANTS.AI.GEMINI_EMBEDDING_001;
    }

    async generateEmbedding(text: string): Promise<number[]> {
        const trimmed = text.trim();
        if (!trimmed) {
            throw new ApplicationError(ERROR_CODES.INVALID_INPUT, ERROR_MESSAGES.AI.TEXT_CONTENT_IS_REQUIRED_FOR_EMBEDDING_GENERATIO, ERROR_KINDS.VALIDATION);
        }

        try {
            const response = await this._client.models.embedContent({
                model: this._model,
                contents: trimmed,
                config: { outputDimensionality: 768 }
            });

            const values = response.embeddings?.[0]?.values;
            if (!values || !Array.isArray(values) || values.length === 0) {
                throw new ApplicationError(ERROR_CODES.EMBEDDING_FAILED, ERROR_MESSAGES.AI.FAILED_TO_RETRIEVE_EMBEDDING_VECTOR_FROM_GEMINI_, ERROR_KINDS.INTERNAL);
            }

            return values;
        } catch (error) {
            if (error instanceof ApplicationError) {
                throw error;
            }
            const msg = error instanceof Error ? error.message : INFRASTRUCTURE_CONSTANTS.AI.EMBEDDING_GENERATION_ERROR;
            throw new ApplicationError(ERROR_CODES.EMBEDDING_GENERATION_FAILED, `Gemini embedding failed: ${msg}`, ERROR_KINDS.INTERNAL);
        }
    }
}
