import pg from "pg";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { envConfig } from "../../../../shared/config/env.config";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

const { Pool } = pg;

export class PrismaKnowledgeBaseRepository implements IKnowledgeBaseRepository {
    private readonly _pool: pg.Pool;

    constructor(pool?: pg.Pool) {
        this._pool = pool || new Pool({
            connectionString: envConfig.DATABASE_URL,
            ssl: { rejectUnauthorized: false },
        });
    }

    async saveDocument(content: string, embedding: number[]): Promise<void> {
        if (!content || !content.trim()) {
            throw new ApplicationError(ERROR_CODES.INVALID_CONTENT, ERROR_MESSAGES.AI.DOCUMENT_CONTENT_CANNOT_BE_EMPTY, ERROR_KINDS.VALIDATION);
        }
        if (!Array.isArray(embedding) || embedding.length === 0) {
            throw new ApplicationError(ERROR_CODES.INVALID_EMBEDDING, ERROR_MESSAGES.AI.EMBEDDING_VECTOR_MUST_BE_A_NON_EMPTY_ARRAY, ERROR_KINDS.VALIDATION);
        }

        const vectorString = `[${embedding.join(INFRASTRUCTURE_CONSTANTS.AI.STR__4)}]`;
        await this._pool.query(
            INFRASTRUCTURE_CONSTANTS.AI.INSERT_INTO_KNOWLEDGE_BASE_CONTENT_EMBEDDING_VAL,
            [content.trim(), vectorString]
        );
    }

    async searchSimilar(queryVector: number[], limit: number = 3): Promise<string[]> {
        if (!Array.isArray(queryVector) || queryVector.length === 0) {
            return [];
        }

        const vectorString = `[${queryVector.join(INFRASTRUCTURE_CONSTANTS.AI.STR__4)}]`;
        const boundedLimit = Math.max(1, Math.min(limit, 10));

        const result = await this._pool.query<{ content: string }>(
            INFRASTRUCTURE_CONSTANTS.AI.SELECT_CONTENT_EMBEDDING_1_VECTOR_AS_DISTANCE_FR,
            [vectorString, boundedLimit]
        );

        return result.rows.map((row) => row.content);
    }
}
