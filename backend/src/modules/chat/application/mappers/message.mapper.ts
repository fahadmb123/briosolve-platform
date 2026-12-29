import type { Prisma } from "@prisma/client";
import { Message, MessageStatus, MessageType } from "../../domain/entities/message.entity";
import { MessageResponseDto } from "../dtos/response/message/message-response.dto";
import { CreateMessageData } from "../../domain/repositories/IMessageRepository";
import { StorageUtil } from "../../../../shared/utils/storage.util";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type MessageRecord = Prisma.MessageGetPayload<{}>;

export class MessageMapper {
    static toDomain(record: MessageRecord): Message {
        const createdAtRaw: unknown = record.created_at;
        const updatedAtRaw: unknown = record.updated_at;
        const deletedAtRaw: unknown = record.deleted_at;

        const parseDate = (val: unknown): Date | null => {
            if (!val) return null;
            if (val instanceof Date) return val;
            if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
                return new Date(Number(val.epochMilliseconds));
            }
            return new Date(val as string | number | Date);
        };

        const messageContent = record.message_type === APPLICATION_CONSTANTS.CHAT.IMAGE
            ? (StorageUtil.getPublicUrl(record.content) ?? record.content)
            : record.content;

        return new Message(
            record.id,
            record.conversation_id,
            record.sender_id,
            messageContent,
            record.message_type as MessageType,
            parseDate(createdAtRaw) ?? new Date(),
            parseDate(updatedAtRaw),
            parseDate(deletedAtRaw)
        );
    }

    static toDto(message: Message, status?: MessageStatus): MessageResponseDto {
        return {
            id: message.id,
            conversation_id: message.conversation_id,
            sender_id: message.sender_id,
            content: message.content,
            message_type: message.message_type,
            status: status || APPLICATION_CONSTANTS.CHAT.SENT,
            created_at: message.created_at,
            updated_at: message.updated_at
        };
    }

    static toPersistence(data: CreateMessageData) {
        return {
            conversation_id: data.conversation_id as never,
            sender_id: data.sender_id as never,
            content: data.content,
            message_type: data.message_type as never
        };
    }
}

