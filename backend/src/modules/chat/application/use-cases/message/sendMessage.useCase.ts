import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IConversationRepository } from "../../../domain/repositories/IConversationRepository";
import { IConversationParticipantRepository } from "../../../domain/repositories/IConversationParticipantRepository";
import { IMessageRepository } from "../../../domain/repositories/IMessageRepository";
import { MessageMapper } from "../../mappers/message.mapper";
import { IMessageDelivery } from "../../interfaces/IMessageDelivery";
import { SendMessageRequestDto } from "../../dtos/request/message/send-message.dto";
import { MessageResponseDto } from "../../dtos/response/message/message-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class SendMessageUseCase implements IUseCase<SendMessageRequestDto, MessageResponseDto> {
    constructor(
        private readonly _conversationRepository: IConversationRepository,
        private readonly _participantRepository: IConversationParticipantRepository,
        private readonly _messageRepository: IMessageRepository,
        private _messageDelivery: IMessageDelivery
    ) {}

    async execute(input: SendMessageRequestDto): Promise<MessageResponseDto> {
        if (!input.conversationId || !input.senderId) {
            throw new ApplicationError(
                ERROR_CODES.VALIDATION_ERROR,
                ERROR_MESSAGES.CHAT.CONVERSATION_ID_AND_SENDER_ID_ARE_REQUIRED,
                ERROR_KINDS.VALIDATION
            );
        }

        if (!input.content || !input.content.trim()) {
            throw new ApplicationError(
                ERROR_CODES.MESSAGE_CONTENT_REQUIRED,
                ERROR_MESSAGES.CHAT.MESSAGE_CONTENT_CANNOT_BE_EMPTY,
                ERROR_KINDS.VALIDATION
            );
        }

        const conversation = await this._conversationRepository.findById(input.conversationId);

        if (!conversation) {
            throw new ApplicationError(
                ERROR_CODES.CONVERSATION_NOT_FOUND,
                ERROR_MESSAGES.CHAT.CONVERSATION_NOT_FOUND,
                ERROR_KINDS.NOT_FOUND
            );
        }

        if (conversation.status !== APPLICATION_CONSTANTS.CHAT.ACTIVE) {
            throw new ApplicationError(
                ERROR_CODES.CONVERSATION_INACTIVE,
                ERROR_MESSAGES.CHAT.THIS_CONVERSATION_IS_NOT_ACTIVE,
                ERROR_KINDS.VALIDATION
            );
        }

        const participants = await this._participantRepository.findByConversationId(input.conversationId);
        const participant = participants.find(p => p.user_id === input.senderId);

        if (!participant) {
            throw new ApplicationError(
                ERROR_CODES.NOT_CONVERSATION_PARTICIPANT,
                ERROR_MESSAGES.CHAT.YOU_ARE_NOT_A_PARTICIPANT_OF_THIS_CONVERSATION,
                ERROR_KINDS.AUTHORIZATION
            );
        }

        const message = await this._messageRepository.create({
            conversation_id: input.conversationId,
            sender_id: input.senderId,
            content: input.content.trim(),
            message_type: input.messageType
        });

        if (!message) {
            throw new ApplicationError(
                ERROR_CODES.MESSAGE_SEND_FAILED,
                ERROR_MESSAGES.CHAT.FAILED_TO_SEND_MESSAGE,
                ERROR_KINDS.INTERNAL
            );
        }

        const recipientUserIds = participants
            .map((p) => p.user_id)
            .filter((id) => String(id).trim() !== String(input.senderId).trim());

        await this._messageDelivery.sendToConversation(
            input.conversationId,
            message,
            recipientUserIds
        );

        return MessageMapper.toDto(message);
    }
}
