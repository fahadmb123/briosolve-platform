import { GoogleGenAI } from "@google/genai";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";

export class GeminiEmbeddingAdapter implements IEmbeddingService {
    private readonly _client: GoogleGenAI;
    private readonly _model: string;

    constructor(apiKey?: string, model?: string) {
        const key = apiKey || envConfig.GEMINI_API_KEY || process.env.GEMINI_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Gemini API key is not configured for Embedding Service", "INTERNAL");
        }
        this._client = new GoogleGenAI({ apiKey: key });
        this._model = model || "gemini-embedding-001";
    }

    async generateEmbedding(text: string): Promise<number[]> {
        const trimmed = text.trim();
        if (!trimmed) {
            throw new ApplicationError("INVALID_INPUT", "Text content is required for embedding generation", "VALIDATION");
        }

        try {
            const response = await this._client.models.embedContent({
                model: this._model,
                contents: trimmed,
                config: { outputDimensionality: 768 }
            });

            const values = response.embeddings?.[0]?.values;
            if (!values || !Array.isArray(values) || values.length === 0) {
                throw new ApplicationError("EMBEDDING_FAILED", "Failed to retrieve embedding vector from Gemini API", "INTERNAL");
            }

            return values;
        } catch (error) {
            if (error instanceof ApplicationError) {
                throw error;
            }
            const msg = error instanceof Error ? error.message : "Embedding generation error";
            throw new ApplicationError("EMBEDDING_GENERATION_FAILED", `Gemini embedding failed: ${msg}`, "INTERNAL");
        }
    }
}
