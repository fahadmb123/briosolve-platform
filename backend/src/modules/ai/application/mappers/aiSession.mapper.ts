import { AiChatSession } from "../../domain/entities/aiSession.entity";
import { AiChatSessionResponseDto } from "../dtos/response/chat-session.response.dto";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export class AiSessionMapper {
    private static parseDate(val: unknown): Date {
        if (!val) return new Date();
        if (val instanceof Date) return val;
        if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
            const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
            return new Date(Number(epoch));
        }
        if (typeof val === "object" && val !== null && typeof val.toString === "function") {
            return new Date(val.toString());
        }
        return new Date(val as string | number | Date);
    }

    static toDomain(record: { id: string; user_id: string; title?: string | null; created_at?: unknown; updated_at?: unknown }): AiChatSession {
        return new AiChatSession({
            id: record.id,
            userId: record.user_id,
            title: record.title ?? APPLICATION_CONSTANTS.AI.EMPTY,
            createdAt: this.parseDate(record.created_at),
            updatedAt: this.parseDate(record.updated_at),
        });
    }

    static toDto(session: AiChatSession): AiChatSessionResponseDto {
        return {
            id: session.id,
            userId: session.userId,
            title: session.title,
            createdAt: session.createdAt,
            updatedAt: session.updatedAt,
        };
    }

    static toDtoList(sessions: AiChatSession[]): AiChatSessionResponseDto[] {
        return sessions.map((s) => this.toDto(s));
    }
}
