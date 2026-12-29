import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IConversationRepository } from "../../../domain/repositories/IConversationRepository";
import { IConversationParticipantRepository } from "../../../domain/repositories/IConversationParticipantRepository";
import { StartConversationRequestDto } from "../../dtos/request/conversation/start-conversation.dto";
import { ConversationResponseDto } from "../../dtos/response/conversation/conversation-response.dto";
import { ConversationMapper } from "../../mappers/conversation.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class StartConversationUseCase implements IUseCase<StartConversationRequestDto, ConversationResponseDto> {
    constructor(
        private readonly _conversationRepository: IConversationRepository,
        private readonly _participantRepository: IConversationParticipantRepository
    ) {}

    async execute(input: StartConversationRequestDto): Promise<ConversationResponseDto> {
        if (!input.userId || !input.recipientId) {
            throw new ApplicationError(
                ERROR_CODES.VALIDATION_ERROR,
                ERROR_MESSAGES.CHAT.USER_ID_AND_RECIPIENT_ID_ARE_REQUIRED,
                ERROR_KINDS.VALIDATION
            );
        }

        if (input.userId === input.recipientId) {
            throw new ApplicationError(
                ERROR_CODES.CANNOT_CHAT_WITH_SELF,
                ERROR_MESSAGES.CHAT.YOU_CANNOT_START_A_CONVERSATION_WITH_YOURSELF,
                ERROR_KINDS.VALIDATION
            );
        }

        const existingConversation = await this._conversationRepository.findDirectConversation(
            input.userId,
            input.recipientId
        );

        if (existingConversation) {
            const details = await this._conversationRepository.findByIdWithDetails(
                existingConversation.id,
                input.userId
            );
            if (details) return details;
            return ConversationMapper.toDto(existingConversation);
        }

        const conversation = await this._conversationRepository.create();

        if (!conversation) {
            throw new ApplicationError(
                ERROR_CODES.CONVERSATION_CREATE_FAILED,
                ERROR_MESSAGES.CHAT.FAILED_TO_CREATE_CONVERSATION,
                ERROR_KINDS.INTERNAL
            );
        }

        await this._participantRepository.createMany([
            {
                conversation_id: conversation.id,
                user_id: input.userId
            },
            {
                conversation_id: conversation.id,
                user_id: input.recipientId
            }
        ]);

        const details = await this._conversationRepository.findByIdWithDetails(
            conversation.id,
            input.userId
        );
        if (details) return details;
        return ConversationMapper.toDto(conversation);
    }
}
