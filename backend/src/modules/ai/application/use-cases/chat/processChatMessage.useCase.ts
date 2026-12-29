import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../../domain/repositories/IAiChatSessionRepository";
import { IAgentAdapter } from "../../../domain/adapters/IAgentAdapter";
import { IAgentTool, ToolExecutionContext } from "../../../domain/adapters/IAgentTool";
import { ILlmAdapter } from "../../../domain/adapters/ILlmAdapter";
import { IAiUsageRepository } from "../../../../subscription/domain/repositories/IAiUsageRepository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { logger } from "../../../../../shared/logger/logger";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class ProcessChatMessageUseCase implements IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto> {
    constructor(
        private readonly _chatRepository: IAiChatRepository,
        private readonly _sessionRepository: IAiChatSessionRepository,
        private readonly _agentAdapter: IAgentAdapter,
        private readonly _tools: IAgentTool[],
        private readonly _llmAdapter: ILlmAdapter,
        private readonly _aiUsageRepository?: IAiUsageRepository
    ) {}

    private async _generateTitle(userMessage: string, assistantReply: string): Promise<string> {
        try {
            const systemPrompt = APPLICATION_CONSTANTS.AI.YOU_ARE_A_CONCISE_CONVERSATION_TITLE_GENERATOR_O;
            const userPrompt = `User inquiry: ${userMessage}\nAssistant answer snippet: ${assistantReply.slice(0, 150)}`;
            const result = await this._llmAdapter.generateJsonResponse<{ title: string }>(systemPrompt, userPrompt);
            if (result?.title && typeof result.title === "string" && result.title.trim().length > 0) {
                return result.title.trim().replace(/^["']|["']$/g, APPLICATION_CONSTANTS.AI.EMPTY).slice(0, 45);
            }
        } catch {
        }
        const cleaned = userMessage.trim().replace(/\s+/g, APPLICATION_CONSTANTS.AI.STR__3);
        return cleaned.length > 35 ? cleaned.slice(0, 35) + APPLICATION_CONSTANTS.AI.STR_ : cleaned;
    }

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        try {
            const historyLimit = input.contextLength === -1
                ? 30
                : (input.contextLength && input.contextLength > 0 ? input.contextLength : 6);

            const history = input.sessionId
                ? await this._chatRepository.findLastMessagesByUserId(input.userId, historyLimit, input.sessionId)
                : [];

            const executionContext: ToolExecutionContext = {
                userId: input.userId,
                role: input.role,
                serviceRequestId: input.serviceRequestId,
            };

            const userRole = executionContext.role === USER_ROLES.PROVIDER ? USER_ROLES.PROVIDER : USER_ROLES.CUSTOMER;
            const activeTools = this._tools.filter((tool) => {
                if (!tool.supportedRoles || tool.supportedRoles.length === 0) return true;
                return tool.supportedRoles.includes(userRole);
            });

            const response = await this._agentAdapter.chat(input.message, history, activeTools, executionContext);
            const responseContent = response.content || APPLICATION_CONSTANTS.AI.I_M_SORRY_I_M_HAVING_TROUBLE_ACCESSING_THAT_INFO;
            const toolCalls = response.toolCalls;

            let effectiveSessionId = input.sessionId;

            if (effectiveSessionId) {
                try {
                    await this._sessionRepository.touch(effectiveSessionId);
                } catch (touchError) {
                    logger.warn({ touchError, sessionId: effectiveSessionId }, APPLICATION_CONSTANTS.AI.FAILED_TO_UPDATE_SESSION_TOUCH_TIMESTAMP);
                }
            } else {
                if (input.sessionLimit && input.sessionLimit > 0) {
                    const existingSessions = await this._sessionRepository.findByUserId(input.userId);
                    if (existingSessions.length >= input.sessionLimit) {
                        throw new ApplicationError(
                            ERROR_CODES.SESSION_LIMIT_EXCEEDED,
                            `You have reached the maximum allowed AI chat sessions (${input.sessionLimit}). Please delete an older session or upgrade your plan.`,
                            ERROR_KINDS.AUTHORIZATION
                        );
                    }
                }

                const title = await this._generateTitle(input.message, responseContent);
                const session = await this._sessionRepository.create({
                    userId: input.userId,
                    title,
                });
                effectiveSessionId = session.id;
            }

            await this._chatRepository.save({
                userId: input.userId,
                role: APPLICATION_CONSTANTS.AI.USER,
                content: input.message,
                sessionId: effectiveSessionId,
            });

            await this._chatRepository.save({
                userId: input.userId,
                role: APPLICATION_CONSTANTS.AI.MODEL,
                content: responseContent,
                toolCalls: toolCalls ?? null,
                sessionId: effectiveSessionId,
            });

            if (this._aiUsageRepository && input.userId) {
                const usedTokens = Math.max(15, Math.ceil(((input.message?.length || 0) + (responseContent.length || 0)) / 3));
                this._aiUsageRepository.recordUsage({
                    userId: input.userId,
                    subscriptionId: input.subscriptionId,
                    featureCode: APPLICATION_CONSTANTS.AI.AI_ASSISTANT_ACCESS,
                    tokensUsed: usedTokens,
                    periodStart: new Date(),
                    periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                }).catch((err) => {
                    logger.warn({ err }, APPLICATION_CONSTANTS.AI.FAILED_TO_RECORD_AI_TOKEN_USAGE);
                });
            }

            return {
                message: responseContent,
                sessionId: effectiveSessionId,
                toolCalls,
            };
        } catch (error) {
            if (error instanceof ApplicationError) {
                throw error;
            }
            logger.error({ error, userId: input.userId, sessionId: input.sessionId }, APPLICATION_CONSTANTS.AI.FAILED_TO_PROCESS_CHAT_MESSAGE);
            return {
                message: APPLICATION_CONSTANTS.AI.I_M_SORRY_I_M_HAVING_TROUBLE_ACCESSING_THAT_INFO,
                sessionId: input.sessionId,
            };
        }
    }
}
