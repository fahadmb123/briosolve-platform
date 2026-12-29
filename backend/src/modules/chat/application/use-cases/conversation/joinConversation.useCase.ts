import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IConversationParticipantRepository } from "../../../domain/repositories/IConversationParticipantRepository";
import { JoinConversationRequestDto } from "../../dtos/request/conversation/join-conversation.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class JoinConversationUseCase implements IUseCase<JoinConversationRequestDto, void> {
    constructor(
        private readonly _participantRepository: IConversationParticipantRepository
    ) {}

    async execute(input: JoinConversationRequestDto): Promise<void> {
        if (!input.conversationId || !input.userId) {
            throw new ApplicationError(
                ERROR_CODES.VALIDATION_ERROR,
                ERROR_MESSAGES.CHAT.CONVERSATION_ID_AND_USER_ID_ARE_REQUIRED,
                ERROR_KINDS.VALIDATION
            );
        }

        const participant = await this._participantRepository.findByConversationAndUser(
            input.conversationId,
            input.userId
        );

        if (!participant) {
            throw new ApplicationError(
                ERROR_CODES.NOT_CONVERSATION_PARTICIPANT,
                ERROR_MESSAGES.CHAT.YOU_ARE_NOT_A_PARTICIPANT_OF_THIS_CONVERSATION,
                ERROR_KINDS.AUTHORIZATION
            );
        }
    }
}
