import type { Prisma } from "@prisma/client";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { CreateAiChatMessageData } from "../../domain/repositories/IAiChatRepository";

export type AiChatMessageRecord = Prisma.AiChatMessageGetPayload<{}>;

export class AiMessageMapper {
    private static parseDate(val: any): Date {
        if (!val) return new Date();
        if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
            const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
            return new Date(Number(epoch));
        }
        return new Date(val);
    }

    static toDomain(record: any): AiChatMessage {
        return new AiChatMessage({
            id: record.id,
            userId: record.user_id,
            role: record.role,
            content: record.content ?? "",
            toolCalls: record.tool_calls ?? null,
            createdAt: this.parseDate(record.created_at),
        });
    }

    static toPersistence(data: CreateAiChatMessageData): Record<string, unknown> {
        const cleanContent = typeof data.content === "string" ? data.content.trim() : "";
        return {
            user_id: data.userId as never,
            role: data.role as never,
            content: cleanContent,
            tool_calls: (data.toolCalls ?? null) as never,
        };
    }
}
