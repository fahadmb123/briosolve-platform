import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IConversationParticipantRepository } from "../../../domain/repositories/IConversationParticipantRepository";
import { IMessageRepository } from "../../../domain/repositories/IMessageRepository";
import { MessageStatus } from "../../../domain/entities/message.entity";
import { GetMessagesRequestDto } from "../../dtos/request/message/get-messages.dto";
import { MessageResponseDto } from "../../dtos/response/message/message-response.dto";
import { MessageMapper } from "../../mappers/message.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class GetMessagesUseCase implements IUseCase<GetMessagesRequestDto, MessageResponseDto[]> {
    constructor(
        private readonly _participantRepository: IConversationParticipantRepository,
        private readonly _messageRepository: IMessageRepository
    ) {}

    async execute(input: GetMessagesRequestDto): Promise<MessageResponseDto[]> {
        if (!input.conversationId || !input.userId) {
            throw new ApplicationError(
                ERROR_CODES.VALIDATION_ERROR,
                ERROR_MESSAGES.CHAT.CONVERSATION_ID_AND_USER_ID_ARE_REQUIRED,
                ERROR_KINDS.VALIDATION
            );
        }

        const participants = await this._participantRepository.findByConversationId(input.conversationId);
        const currentParticipant = participants.find(
            p => String(p.user_id).trim() === String(input.userId).trim()
        );

        if (!currentParticipant) {
            throw new ApplicationError(
                ERROR_CODES.NOT_CONVERSATION_PARTICIPANT,
                ERROR_MESSAGES.CHAT.YOU_ARE_NOT_ALLOWED_TO_ACCESS_THIS_CONVERSATION,
                ERROR_KINDS.AUTHORIZATION
            );
        }

        const messages = await this._messageRepository.findByConversation(
            input.conversationId,
            input.cursor,
            input.limit
        );

        const otherParticipant = participants.find(
            p => String(p.user_id).trim() !== String(input.userId).trim()
        );
        const otherLastRead = otherParticipant?.last_read_at
            ? new Date(otherParticipant.last_read_at).getTime()
            : 0;

        return messages.map(message => {
            let status: MessageStatus = APPLICATION_CONSTANTS.CHAT.DELIVERED;
            if (String(message.sender_id).trim() === String(input.userId).trim()) {
                const msgTime = new Date(message.created_at).getTime();
                status = (otherLastRead > 0 && otherLastRead >= msgTime) ? APPLICATION_CONSTANTS.CHAT.READ : APPLICATION_CONSTANTS.CHAT.DELIVERED;
            } else {
                status = APPLICATION_CONSTANTS.CHAT.READ;
            }
            return MessageMapper.toDto(message, status);
        });
    }
}

