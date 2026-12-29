import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IConversationParticipantRepository } from "../../../domain/repositories/IConversationParticipantRepository";
import { IMessageDelivery } from "../../interfaces/IMessageDelivery";
import { MarkMessagesAsReadRequestDto } from "../../dtos/request/message/mark-messages-as-read.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class MarkMessagesAsReadUseCase implements IUseCase<MarkMessagesAsReadRequestDto, void> {
    constructor(
        private readonly _participantRepository: IConversationParticipantRepository,
        private readonly _messageDelivery: IMessageDelivery
    ) {}

    async execute(input: MarkMessagesAsReadRequestDto): Promise<void> {
        if (!input.conversationId || !input.userId) {
            throw new ApplicationError(
                ERROR_CODES.VALIDATION_ERROR,
                ERROR_MESSAGES.CHAT.CONVERSATION_ID_AND_USER_ID_ARE_REQUIRED,
                ERROR_KINDS.VALIDATION
            );
        }

        const participants = await this._participantRepository.findByConversationId(input.conversationId);
        const participant = participants.find(p => p.user_id === input.userId);

        if (!participant) {
            throw new ApplicationError(
                ERROR_CODES.NOT_CONVERSATION_PARTICIPANT,
                ERROR_MESSAGES.CHAT.YOU_ARE_NOT_A_PARTICIPANT_OF_THIS_CONVERSATION,
                ERROR_KINDS.AUTHORIZATION
            );
        }

        await this._participantRepository.updateLastReadAt(
            input.conversationId,
            input.userId
        );

        const recipientUserIds = participants
            .map((p) => p.user_id)
            .filter((id) => String(id).trim() !== String(input.userId).trim());

        await this._messageDelivery.emitReadReceipt(input.conversationId, input.userId, recipientUserIds);
    }
}

