import { db } from "../../../../shared/database/client";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { CreateAiChatMessageData, IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { AiMessageMapper } from "../../application/mappers/aiMessage.mapper";

export class PrismaAiChatRepository implements IAiChatRepository {
    async save(data: CreateAiChatMessageData): Promise<AiChatMessage> {
        const persistencePayload = AiMessageMapper.toPersistence(data);
        const record = await db.orm.public.ai_chat_messages.create(persistencePayload as never);
        return AiMessageMapper.toDomain(record);
    }

    async findLastMessagesByUserId(userId: string, limit: number = 15): Promise<AiChatMessage[]> {
        const records = await db.orm.public.ai_chat_messages
            .where({ user_id: userId as never })
            .orderBy((m) => m.created_at.desc())
            .limit(limit)
            .all();

        const domain = records.map((record) => AiMessageMapper.toDomain(record));
        domain.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
        return domain;
    }
}
