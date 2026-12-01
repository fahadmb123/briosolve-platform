import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IAiChatSessionRepository } from "../../../domain/repositories/IAiChatSessionRepository";

export interface DeleteAiChatSessionInputDto {
    userId: string;
    sessionId: string;
}

export class DeleteAiChatSessionUseCase implements IUseCase<DeleteAiChatSessionInputDto, void> {
    constructor(private readonly _sessionRepository: IAiChatSessionRepository) {}

    async execute(input: DeleteAiChatSessionInputDto): Promise<void> {
        const session = await this._sessionRepository.findById(input.sessionId);
        if (!session || session.userId !== input.userId) {
            return;
        }
        await this._sessionRepository.delete(input.sessionId);
    }
}
