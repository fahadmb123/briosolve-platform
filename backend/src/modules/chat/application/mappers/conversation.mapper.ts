import type { Prisma } from "@prisma/client";
import { Conversation, ConversationStatus } from "../../domain/entities/conversation.entity";
import { ConversationResponseDto } from "../dtos/response/conversation/conversation-response.dto";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type ConversationRecord = Prisma.ConversationGetPayload<{}>;

export class ConversationMapper {
    static toDomain(record: ConversationRecord): Conversation {
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const updatedAtRaw = record.updated_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        const parseDate = (val: unknown): Date => {
            if (!val) return new Date();
            if (val instanceof Date) return val;
            if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
                return new Date(Number(val.epochMilliseconds));
            }
            return new Date(val as string | number | Date);
        };

        return new Conversation(
            record.id,
            record.status as ConversationStatus,
            parseDate(createdAtRaw),
            parseDate(updatedAtRaw)
        );
    }

    static toDto(conversation: Conversation): ConversationResponseDto {
        return {
            id: conversation.id,
            status: conversation.status,
            created_at: conversation.created_at,
            updated_at: conversation.updated_at
        };
    }

    static toPersistence(type: "DIRECT" | "GROUP" = APPLICATION_CONSTANTS.CHAT.DIRECT, status: "ACTIVE" | "ARCHIVED" = APPLICATION_CONSTANTS.CHAT.ACTIVE) {
        return {
            type,
            status
        };
    }
}

