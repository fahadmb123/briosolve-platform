import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IAiChatRepository } from "../../../domain/repositories/IAiChatRepository";
import { AiChatMessage } from "../../../domain/entities/aiMessage.entity";

export interface GetChatHistoryInputDto {
    userId: string;
    limit?: number;
    sessionId?: string;
    before?: string;
    offset?: number;
}

export class GetChatHistoryUseCase implements IUseCase<GetChatHistoryInputDto, AiChatMessage[]> {
    constructor(private readonly _chatRepository: IAiChatRepository) {}

    async execute(input: GetChatHistoryInputDto): Promise<AiChatMessage[]> {
        return await this._chatRepository.findLastMessagesByUserId(
            input.userId,
            input.limit ?? 20,
            input.sessionId,
            input.before,
            input.offset
        );
    }
}
