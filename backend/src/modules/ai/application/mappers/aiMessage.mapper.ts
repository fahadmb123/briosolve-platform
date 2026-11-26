import { AiChatMessage } from "../../domain/entities/aiMessage.entity";

export class AiMessageMapper {
    static toDomain(raw: any): AiChatMessage {
        return new AiChatMessage({
            id: raw.id,
            userId: raw.user_id,
            role: raw.role,
            content: raw.content,
            toolCalls: raw.tool_calls,
            createdAt: raw.created_at ? new Date(raw.created_at) : new Date(),
        });
    }
}
