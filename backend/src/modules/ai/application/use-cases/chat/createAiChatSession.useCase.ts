import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IAiChatSessionRepository } from "../../../domain/repositories/IAiChatSessionRepository";
import { AiChatSession } from "../../../domain/entities/aiSession.entity";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export interface CreateAiChatSessionInputDto {
    userId: string;
    title?: string;
    sessionLimit?: number;
}

export class CreateAiChatSessionUseCase implements IUseCase<CreateAiChatSessionInputDto, AiChatSession> {
    constructor(private readonly _sessionRepository: IAiChatSessionRepository) {}

    async execute(input: CreateAiChatSessionInputDto): Promise<AiChatSession> {
        if (input.sessionLimit && input.sessionLimit > 0) {
            const existing = await this._sessionRepository.findByUserId(input.userId);
            if (existing.length >= input.sessionLimit) {
                throw new ApplicationError(
                    ERROR_CODES.SESSION_LIMIT_EXCEEDED,
                    `You have reached the maximum allowed AI chat sessions (${input.sessionLimit}). Please delete an older session or upgrade your plan.`,
                    ERROR_KINDS.AUTHORIZATION
                );
            }
        }

        const title = (input.title && input.title.trim().length > 0)
            ? input.title.trim()
            : APPLICATION_CONSTANTS.AI.NEW_CHAT;

        return await this._sessionRepository.create({
            userId: input.userId,
            title,
        });
    }
}
