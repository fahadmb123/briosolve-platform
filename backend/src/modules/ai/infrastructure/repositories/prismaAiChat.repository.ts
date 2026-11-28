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

    async findLastMessagesByUserId(
        userId: string,
        limit: number = 20,
        sessionId?: string,
        before?: string,
        offset?: number
    ): Promise<AiChatMessage[]> {
        let query = sessionId
            ? db.orm.public.ai_chat_messages.where({ user_id: userId as never, session_id: sessionId as never })
            : db.orm.public.ai_chat_messages.where({ user_id: userId as never });

        let queryWithOffset = query.orderBy((m) => m.created_at.desc());

        if (offset !== undefined && offset > 0) {
            queryWithOffset = queryWithOffset.offset(offset);
        }

        const records = await queryWithOffset.limit(limit).all();

        let domain = records.reverse().map((record) => AiMessageMapper.toDomain(record));

        if (before) {
            const beforeTime = new Date(before).getTime();
            domain = domain.filter((msg) => msg.createdAt.getTime() < beforeTime);
        }

        domain.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
        return domain;
    }
}
