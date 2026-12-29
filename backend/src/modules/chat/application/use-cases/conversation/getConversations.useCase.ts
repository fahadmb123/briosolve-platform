import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IConversationRepository } from "../../../domain/repositories/IConversationRepository";
import { GetConversationsRequestDto } from "../../dtos/request/conversation/get-conversations.dto";
import { ConversationResponseDto } from "../../dtos/response/conversation/conversation-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class GetConversationsUseCase implements IUseCase<GetConversationsRequestDto, ConversationResponseDto[]> {
    constructor(
        private readonly _conversationRepository: IConversationRepository
    ) {}

    async execute(input: GetConversationsRequestDto): Promise<ConversationResponseDto[]> {
        if (!input.userId) {
            throw new ApplicationError(
                ERROR_CODES.VALIDATION_ERROR,
                ERROR_MESSAGES.CHAT.USER_ID_IS_REQUIRED,
                ERROR_KINDS.VALIDATION
            );
        }

        return await this._conversationRepository.findByUserIdWithDetails(input.userId);
    }
}

