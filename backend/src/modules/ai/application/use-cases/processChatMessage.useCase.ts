import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../dtos/response/chat-with-ai.response.dto";
import { AiTokenUsageDto } from "../dtos/response/ai-usage.response.dto";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../domain/repositories/IAiChatSessionRepository";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { IAiUsageRepository } from "../../../subscription/domain/repositories/IAiUsageRepository";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { logger } from "../../../../shared/logger/logger";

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
            const systemPrompt = "You are a concise conversation title generator. Output a valid JSON object with a single 'title' field containing a short 2 to 5 word summary of the user inquiry. No punctuation, no quotes.";
            const userPrompt = `User inquiry: ${userMessage}\nAssistant answer snippet: ${assistantReply.slice(0, 150)}`;
            const result = await this._llmAdapter.generateJsonResponse<{ title: string }>(systemPrompt, userPrompt);
            if (result?.title && typeof result.title === "string" && result.title.trim().length > 0) {
                return result.title.trim().replace(/^["']|["']$/g, "").slice(0, 45);
            }
        } catch {
        }
        const cleaned = userMessage.trim().replace(/\s+/g, " ");
        return cleaned.length > 35 ? cleaned.slice(0, 35) + "..." : cleaned;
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

            const userRole = executionContext.role === "PROVIDER" ? "PROVIDER" : "CUSTOMER";
            const activeTools = this._tools.filter((tool) => {
                if (!tool.supportedRoles || tool.supportedRoles.length === 0) return true;
                return tool.supportedRoles.includes(userRole);
            });

            const response = await this._agentAdapter.chat(input.message, history, activeTools, executionContext);
            const responseContent = response.content || "I'm sorry, I'm having trouble accessing that information right now. Please try again later.";
            const toolCalls = response.toolCalls;

            let effectiveSessionId = input.sessionId;

            if (effectiveSessionId) {
                try {
                    await this._sessionRepository.touch(effectiveSessionId);
                } catch (touchError) {
                    logger.warn({ touchError, sessionId: effectiveSessionId }, "Failed to update session touch timestamp");
                }
            } else {
                if (input.sessionLimit && input.sessionLimit > 0) {
                    const existingSessions = await this._sessionRepository.findByUserId(input.userId);
                    if (existingSessions.length >= input.sessionLimit) {
                        throw new ApplicationError(
                            "SESSION_LIMIT_EXCEEDED",
                            `You have reached the maximum allowed AI chat sessions (${input.sessionLimit}). Please delete an older session or upgrade your plan.`,
                            "AUTHORIZATION"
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
                role: "user",
                content: input.message,
                sessionId: effectiveSessionId,
            });

            await this._chatRepository.save({
                userId: input.userId,
                role: "model",
                content: responseContent,
                toolCalls: toolCalls ?? null,
                sessionId: effectiveSessionId,
            });

            let usageDto: AiTokenUsageDto | undefined = undefined;
            if (this._aiUsageRepository && input.userId) {
                const usedTokens = Math.max(15, Math.ceil(((input.message?.length || 0) + (responseContent.length || 0)) / 3));
                const usageRecord = await this._aiUsageRepository.recordUsage({
                    userId: input.userId,
                    subscriptionId: input.subscriptionId,
                    featureCode: "ai_assistant_access",
                    tokensUsed: usedTokens,
                    periodStart: new Date(),
                    periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                }).catch((err: Error) => {
                    logger.warn({ err }, "Failed to record AI token usage");
                    return null;
                });

                if (usageRecord) {
                    const limit = input.tokenLimit !== undefined ? input.tokenLimit : -1;
                    const tokensRemaining = limit === -1 ? null : Math.max(0, limit - usageRecord.tokens_used);
                    const percentUsed = limit > 0 ? Math.min(100, Math.round((usageRecord.tokens_used / limit) * 100)) : 0;
                    usageDto = {
                        tokensUsed: usageRecord.tokens_used,
                        limitValue: limit,
                        tokensRemaining,
                        percentUsed,
                        requestsCount: usageRecord.requests_count,
                        tier: input.tier || "FREE",
                        planName: input.planName || "Starter",
                        periodEnd: usageRecord.period_end ? usageRecord.period_end.toISOString() : null,
                        lastTokens: usedTokens
                    };
                }
            }

            return {
                message: responseContent,
                sessionId: effectiveSessionId,
                toolCalls,
                usage: usageDto,
            };
        } catch (error) {
            if (error instanceof ApplicationError) {
                throw error;
            }
            logger.error({ error, userId: input.userId, sessionId: input.sessionId }, "Failed to process chat message");
            return {
                message: "I'm sorry, I'm having trouble accessing that information right now. Please try again later.",
                sessionId: input.sessionId,
            };
        }
    }
}
