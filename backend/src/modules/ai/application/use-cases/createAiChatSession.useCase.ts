import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { IAiChatSessionRepository } from "../../domain/repositories/IAiChatSessionRepository";
import { AiChatSession } from "../../domain/entities/aiSession.entity";

export interface CreateAiChatSessionInputDto {
    userId: string;
    title?: string;
}

export class CreateAiChatSessionUseCase implements IUseCase<CreateAiChatSessionInputDto, AiChatSession> {
    constructor(private readonly _sessionRepository: IAiChatSessionRepository) {}

    async execute(input: CreateAiChatSessionInputDto): Promise<AiChatSession> {
        const title = (input.title && input.title.trim().length > 0)
            ? input.title.trim()
            : "New Chat";
        return await this._sessionRepository.create({
            userId: input.userId,
            title,
        });
    }
}
