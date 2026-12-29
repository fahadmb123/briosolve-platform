import type { Prisma } from "@prisma/client";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { CreateAiChatMessageData } from "../../domain/repositories/IAiChatRepository";
import { ChatMessageHistoryItemDto } from "../dtos/response/chat-history.response.dto";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type AiChatMessageRecord = Prisma.AiChatMessageGetPayload<{}>;

export class AiMessageMapper {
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

    static toDomain(record: { id: string; session_id?: string | null; user_id?: string; role: string; content: string; tool_calls?: unknown; created_at?: unknown }): AiChatMessage {
        return new AiChatMessage({
            id: record.id,
            userId: record.user_id ?? APPLICATION_CONSTANTS.AI.EMPTY,
            role: record.role as "user" | "model",
            content: record.content ?? APPLICATION_CONSTANTS.AI.EMPTY,
            toolCalls: record.tool_calls as AiChatMessage["toolCalls"] ?? null,
            sessionId: record.session_id ?? undefined,
            createdAt: this.parseDate(record.created_at),
        });
    }

    static toPersistence(data: CreateAiChatMessageData): Record<string, unknown> {
        const cleanContent = typeof data.content === "string" ? data.content.trim() : APPLICATION_CONSTANTS.AI.EMPTY;
        const payload: Record<string, unknown> = {
            user_id: data.userId as never,
            role: data.role as never,
            content: cleanContent,
            tool_calls: (data.toolCalls ?? null) as never,
        };
        if (data.sessionId) {
            payload.session_id = data.sessionId as never;
        }
        return payload;
    }

    static toDto(message: AiChatMessage): ChatMessageHistoryItemDto {
        return {
            id: message.id,
            role: message.role,
            content: message.content,
            toolCalls: message.toolCalls,
            sessionId: message.sessionId,
            createdAt: message.createdAt,
        };
    }

    static toDtoList(messages: AiChatMessage[]): ChatMessageHistoryItemDto[] {
        return messages.map((m) => this.toDto(m));
    }
}
