import { db } from "../../../../shared/database/client";
import { AiChatSession } from "../../domain/entities/aiSession.entity";
import { CreateAiChatSessionData, IAiChatSessionRepository } from "../../domain/repositories/IAiChatSessionRepository";
import { AiSessionMapper } from "../../application/mappers/aiSession.mapper";

export class PrismaAiChatSessionRepository implements IAiChatSessionRepository {
    async create(data: CreateAiChatSessionData): Promise<AiChatSession> {
        const record = await db.orm.public.ai_chat_sessions.create({
            user_id: data.userId as never,
            title: data.title as never,
        });
        return AiSessionMapper.toDomain(record);
    }

    async findById(id: string): Promise<AiChatSession | null> {
        const record = await db.orm.public.ai_chat_sessions.where({ id: id as never }).first();
        if (!record) return null;
        return AiSessionMapper.toDomain(record);
    }

    async findByUserId(userId: string): Promise<AiChatSession[]> {
        const records = await db.orm.public.ai_chat_sessions
            .where({ user_id: userId as never })
            .orderBy((s) => s.updated_at.desc())
            .all();
        return records.map((record) => AiSessionMapper.toDomain(record));
    }

    async updateTitle(id: string, title: string): Promise<AiChatSession> {
        await db.orm.public.ai_chat_sessions
            .where({ id: id as never })
            .update({
                title: title as never,
                updated_at: Temporal.Now.instant() as never,
            });
        const updated = await this.findById(id);
        if (!updated) {
            throw new Error(`Chat session ${id} not found after update`);
        }
        return updated;
    }

    async touch(id: string): Promise<void> {
        await db.orm.public.ai_chat_sessions
            .where({ id: id as never })
            .update({
                updated_at: Temporal.Now.instant() as never,
            });
    }

    async delete(id: string): Promise<void> {
        await db.orm.public.ai_chat_sessions
            .where({ id: id as never })
            .delete();
    }
}
