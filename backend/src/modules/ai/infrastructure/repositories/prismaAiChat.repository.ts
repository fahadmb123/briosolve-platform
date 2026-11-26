import { db } from "../../../../shared/database/client";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { CreateAiChatMessageData, IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { AiMessageMapper } from "../../application/mappers/aiMessage.mapper";

export class PrismaAiChatRepository implements IAiChatRepository {
    async save(data: CreateAiChatMessageData): Promise<AiChatMessage> {
        const cleanContent = typeof data.content === "string" ? data.content : "";
        const record = await db.orm.public.ai_chat_messages.create({
            user_id: data.userId as never,
            role: data.role as never,
            content: cleanContent,
            tool_calls: (data.toolCalls ?? null) as never,
        } as never);

        return AiMessageMapper.toDomain(record);
    }

    async findLastMessagesByUserId(userId: string, limit: number = 15): Promise<AiChatMessage[]> {
        const records = await db.orm.public.ai_chat_messages
            .where({ user_id: userId as never })
            .orderBy((m) => m.created_at.desc())
            .limit(limit)
            .all();

        const sorted = [...records].reverse();
        return sorted.map((record) => AiMessageMapper.toDomain(record));
    }
}
