import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../domain/repositories/IAiChatSessionRepository";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";

export class TriageRouterUseCase implements IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto> {
    constructor(
        private readonly _chatRepository: IAiChatRepository,
        private readonly _sessionRepository: IAiChatSessionRepository,
        private readonly _intentClassifier: ITriageIntentClassifier,
        private readonly _processChatMessageUseCase: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>
    ) { }

    private async resolveSessionId(userId: string, requestedSessionId?: string, initialMessage?: string): Promise<string> {
        if (requestedSessionId) {
            const existing = await this._sessionRepository.findById(requestedSessionId);
            if (existing && existing.userId === userId) {
                return existing.id;
            }
        }
        const cleaned = (initialMessage ?? "").trim().replace(/\s+/g, " ");
        const title = cleaned.length > 0 ? (cleaned.length > 35 ? cleaned.slice(0, 35) + "..." : cleaned) : "New Chat";
        const session = await this._sessionRepository.create({
            userId,
            title,
        });
        return session.id;
    }

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        try {
            const effectiveSessionId = await this.resolveSessionId(input.userId, input.sessionId, input.message);
            const enrichedInput: ProcessChatMessageRequestDto = {
                ...input,
                sessionId: effectiveSessionId,
            };

            const history = await this._chatRepository.findLastMessagesByUserId(input.userId, 15, effectiveSessionId);

            let intent: string = "GENERAL_QUERY";
            try {
                const classification = await this._intentClassifier.classify(input.message, history);
                intent = classification.intent;
            } catch {
                intent = "GENERAL_QUERY";
            }

            if (intent === "UNSAFE_OR_MALICIOUS") {
                const securityMessage = "I cannot fulfill this request due to security restrictions.";
                await this._chatRepository.save({
                    userId: input.userId,
                    role: "user",
                    content: input.message,
                    sessionId: effectiveSessionId,
                });
                await this._chatRepository.save({
                    userId: input.userId,
                    role: "model",
                    content: securityMessage,
                    sessionId: effectiveSessionId,
                });
                await this._sessionRepository.touch(effectiveSessionId);
                return {
                    message: securityMessage,
                    sessionId: effectiveSessionId,
                };
            }

            if (intent === "SUPPORT_TICKET") {
                const supportMessage = "Support requests and ticket inquiries are handled by our dedicated Support Center. Please submit a ticket via the Support section.";
                await this._chatRepository.save({
                    userId: input.userId,
                    role: "user",
                    content: input.message,
                    sessionId: effectiveSessionId,
                });
                await this._chatRepository.save({
                    userId: input.userId,
                    role: "model",
                    content: supportMessage,
                    sessionId: effectiveSessionId,
                });
                await this._sessionRepository.touch(effectiveSessionId);
                return {
                    message: supportMessage,
                    sessionId: effectiveSessionId,
                };
            }

            return await this._processChatMessageUseCase.execute(enrichedInput);
        } catch {
            return {
                message: "I'm sorry, I'm having trouble accessing that information right now. Please try again later.",
                sessionId: input.sessionId,
            };
        }
    }
}
