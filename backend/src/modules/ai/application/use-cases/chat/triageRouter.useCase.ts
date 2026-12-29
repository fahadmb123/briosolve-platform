import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../../domain/repositories/IAiChatSessionRepository";
import { ITriageIntentClassifier } from "../../../domain/adapters/ITriageIntentClassifier";
import { logger } from "../../../../../shared/logger/logger";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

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

            const trimmedMessage = (input.message || APPLICATION_CONSTANTS.AI.EMPTY).trim();
            const isDirectSelectionOrCommand = /^(?:#?\d+|compare(?:\s+quotations?)?|accept(?:\s+quotation)?|yes|no|service\s*request\s*#?\d+|booking\s*#?\d+|ticket\s*#?\d+|option\s*#?\d+)/i.test(trimmedMessage);

            if (isDirectSelectionOrCommand) {
                return await this._processChatMessageUseCase.execute(enrichedInput);
            }

            const history = verifiedSessionId
                ? await this._chatRepository.findLastMessagesByUserId(input.userId, 4, verifiedSessionId)
                : [];

            let intent: string = APPLICATION_CONSTANTS.AI.GENERAL_QUERY;
            try {
                const classification = await this._intentClassifier.classify(input.message, history);
                intent = classification.intent;
            } catch {
                intent = APPLICATION_CONSTANTS.AI.GENERAL_QUERY;
            }

            if (intent === APPLICATION_CONSTANTS.AI.UNSAFE_OR_MALICIOUS) {
                const securityMessage = APPLICATION_CONSTANTS.AI.I_CANNOT_FULFILL_THIS_REQUEST_DUE_TO_SECURITY_RE;
                if (verifiedSessionId) {
                    await this._chatRepository.save({
                        userId: input.userId,
                        role: APPLICATION_CONSTANTS.AI.USER,
                        content: input.message,
                        sessionId: verifiedSessionId,
                    });
                    await this._chatRepository.save({
                        userId: input.userId,
                        role: APPLICATION_CONSTANTS.AI.MODEL,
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

            if (intent === APPLICATION_CONSTANTS.AI.SUPPORT_TICKET) {
                const supportMessage = APPLICATION_CONSTANTS.AI.TO_FILE_A_NEW_SUPPORT_TICKET_OR_DISPUTE_PLEASE_V;
                if (verifiedSessionId) {
                    await this._chatRepository.save({
                        userId: input.userId,
                        role: APPLICATION_CONSTANTS.AI.USER,
                        content: input.message,
                        sessionId: verifiedSessionId,
                    });
                    await this._chatRepository.save({
                        userId: input.userId,
                        role: APPLICATION_CONSTANTS.AI.MODEL,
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
            logger.error({ error, userId: input.userId, sessionId: input.sessionId }, APPLICATION_CONSTANTS.AI.TRIAGE_ROUTER_FAILED_TO_PROCESS_MESSAGE);
            return {
                message: APPLICATION_CONSTANTS.AI.I_M_SORRY_I_M_HAVING_TROUBLE_ACCESSING_THAT_INFO,
                sessionId: input.sessionId,
            };
        }
    }
}
