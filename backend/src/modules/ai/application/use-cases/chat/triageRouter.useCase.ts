import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../../domain/repositories/IAiChatSessionRepository";
import { ITriageIntentClassifier } from "../../../domain/adapters/ITriageIntentClassifier";
import { logger } from "../../../../../shared/logger/logger";

export class TriageRouterUseCase implements IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto> {
    constructor(
        private readonly _chatRepository: IAiChatRepository,
        private readonly _sessionRepository: IAiChatSessionRepository,
        private readonly _intentClassifier: ITriageIntentClassifier,
        private readonly _processChatMessageUseCase: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>
    ) {}

    private async _validateSessionId(userId: string, requestedSessionId?: string): Promise<string | undefined> {
        if (!requestedSessionId) {
            return undefined;
        }
        const existing = await this._sessionRepository.findById(requestedSessionId);
        if (existing && existing.userId === userId) {
            return existing.id;
        }
        return undefined;
    }

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        try {
            const verifiedSessionId = await this._validateSessionId(input.userId, input.sessionId);
            const enrichedInput: ProcessChatMessageRequestDto = {
                ...input,
                sessionId: verifiedSessionId,
            };

            const trimmedMessage = (input.message || "").trim();
            const isDirectSelectionOrCommand = /^(?:#?\d+|compare(?:\s+quotations?)?|accept(?:\s+quotation)?|yes|no|service\s*request\s*#?\d+|booking\s*#?\d+|ticket\s*#?\d+|option\s*#?\d+)/i.test(trimmedMessage);

            if (isDirectSelectionOrCommand) {
                return await this._processChatMessageUseCase.execute(enrichedInput);
            }

            const history = verifiedSessionId
                ? await this._chatRepository.findLastMessagesByUserId(input.userId, 4, verifiedSessionId)
                : [];

            let intent: string = "GENERAL_QUERY";
            try {
                const classification = await this._intentClassifier.classify(input.message, history);
                intent = classification.intent;
            } catch {
                intent = "GENERAL_QUERY";
            }

            if (intent === "UNSAFE_OR_MALICIOUS") {
                const securityMessage = "I cannot fulfill this request due to security restrictions.";
                if (verifiedSessionId) {
                    await this._chatRepository.save({
                        userId: input.userId,
                        role: "user",
                        content: input.message,
                        sessionId: verifiedSessionId,
                    });
                    await this._chatRepository.save({
                        userId: input.userId,
                        role: "model",
                        content: securityMessage,
                        sessionId: verifiedSessionId,
                    });
                    try {
                        await this._sessionRepository.touch(verifiedSessionId);
                    } catch {}
                }
                return {
                    message: securityMessage,
                    sessionId: verifiedSessionId,
                };
            }

            if (intent === "SUPPORT_TICKET") {
                const supportMessage = "To file a new support ticket or dispute, please visit our Support Center via your account dashboard. If you'd like to check the status or updates on any existing tickets you've already submitted, just let me know!";
                if (verifiedSessionId) {
                    await this._chatRepository.save({
                        userId: input.userId,
                        role: "user",
                        content: input.message,
                        sessionId: verifiedSessionId,
                    });
                    await this._chatRepository.save({
                        userId: input.userId,
                        role: "model",
                        content: supportMessage,
                        sessionId: verifiedSessionId,
                    });
                    try {
                        await this._sessionRepository.touch(verifiedSessionId);
                    } catch {}
                }
                return {
                    message: supportMessage,
                    sessionId: verifiedSessionId,
                };
            }

            return await this._processChatMessageUseCase.execute(enrichedInput);
        } catch (error) {
            logger.error({ error, userId: input.userId, sessionId: input.sessionId }, "Triage router failed to process message");
            return {
                message: "I'm sorry, I'm having trouble accessing that information right now. Please try again later.",
                sessionId: input.sessionId,
            };
        }
    }
}
