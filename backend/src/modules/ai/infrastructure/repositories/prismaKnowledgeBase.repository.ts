import pg from "pg";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { envConfig } from "../../../../shared/config/env.config";
import { ApplicationError } from "../../../../shared/errors/applicationError";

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
            throw new ApplicationError("INVALID_CONTENT", "Document content cannot be empty", "VALIDATION");
        }
        if (!Array.isArray(embedding) || embedding.length === 0) {
            throw new ApplicationError("INVALID_EMBEDDING", "Embedding vector must be a non-empty array", "VALIDATION");
        }

        const vectorString = `[${embedding.join(",")}]`;
        await this._pool.query(
            "INSERT INTO knowledge_base (content, embedding) VALUES ($1, $2::vector)",
            [content.trim(), vectorString]
        );
    }

    async searchSimilar(queryVector: number[], limit: number = 3): Promise<string[]> {
        if (!Array.isArray(queryVector) || queryVector.length === 0) {
            return [];
        }

        const vectorString = `[${queryVector.join(",")}]`;
        const boundedLimit = Math.max(1, Math.min(limit, 10));

        const result = await this._pool.query<{ content: string }>(
            `SELECT content, (embedding <=> $1::vector) AS distance 
             FROM knowledge_base 
             ORDER BY distance ASC 
             LIMIT $2`,
            [vectorString, boundedLimit]
        );

        return result.rows.map((row) => row.content);
    }
}
