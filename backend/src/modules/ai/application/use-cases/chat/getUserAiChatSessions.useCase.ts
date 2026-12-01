import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IAiChatSessionRepository } from "../../../domain/repositories/IAiChatSessionRepository";
import { AiChatSession } from "../../../domain/entities/aiSession.entity";

export interface GetUserAiChatSessionsInputDto {
    userId: string;
}

export class GetUserAiChatSessionsUseCase implements IUseCase<GetUserAiChatSessionsInputDto, AiChatSession[]> {
    constructor(private readonly _sessionRepository: IAiChatSessionRepository) {}

    async execute(input: GetUserAiChatSessionsInputDto): Promise<AiChatSession[]> {
        return await this._sessionRepository.findByUserId(input.userId);
    }
}
