import { BaseController } from "../../../../shared/base/controller/baseController";
import type { NextFunction, Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CompareQuotationsRequestDto } from "../../application/dtos/request/compare-quotations.request.dto";
import { CompareQuotationsResponseDto } from "../../application/dtos/response/compare-quotations.response.dto";
import { ProcessChatMessageRequestDto } from "../../application/dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../application/dtos/response/chat-with-ai.response.dto";
import { GetChatHistoryInputDto } from "../../application/use-cases/getChatHistory.useCase";
import { CreateAiChatSessionInputDto } from "../../application/use-cases/createAiChatSession.useCase";
import { GetUserAiChatSessionsInputDto } from "../../application/use-cases/getUserAiChatSessions.useCase";
import { DeleteAiChatSessionInputDto } from "../../application/use-cases/deleteAiChatSession.useCase";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { GetTopDemandedServicesInputDto } from "../../application/use-cases/getTopDemandedServices.useCase";
import { GetTopDemandedServicesResponseDto } from "../../application/dtos/response/top-demanded-services.response.dto";
import { GetAiUsageInputDto } from "../../application/use-cases/getAiUsage.useCase";
import { AiTokenUsageDto } from "../../application/dtos/response/ai-usage.response.dto";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { AiChatSession } from "../../domain/entities/aiSession.entity";
import { AiMessageMapper } from "../../application/mappers/aiMessage.mapper";
import { AiSessionMapper } from "../../application/mappers/aiSession.mapper";

export class AiController extends BaseController {
    constructor(
        private readonly _compareQuotationsUseCase: IUseCase<CompareQuotationsRequestDto, CompareQuotationsResponseDto>,
        private readonly _chatUseCase: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>,
        private readonly _getChatHistoryUseCase: IUseCase<GetChatHistoryInputDto, AiChatMessage[]>,
        private readonly _createSessionUseCase: IUseCase<CreateAiChatSessionInputDto, AiChatSession>,
        private readonly _getUserSessionsUseCase: IUseCase<GetUserAiChatSessionsInputDto, AiChatSession[]>,
        private readonly _deleteSessionUseCase: IUseCase<DeleteAiChatSessionInputDto, void>,
        private readonly _getTopProvidersUseCase: IUseCase<void, TopProvidersResponseDto>,
        private readonly _getTopDemandedServicesUseCase: IUseCase<GetTopDemandedServicesInputDto, GetTopDemandedServicesResponseDto>,
        private readonly _getAiUsageUseCase?: IUseCase<GetAiUsageInputDto, AiTokenUsageDto>
    ) {
        super();
    }

    compareQuotations = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const customerId = req.user?.userId;
            const { serviceRequestId, topN } = req.body;

            const response = await this._compareQuotationsUseCase.execute({
                userId: customerId!,
                serviceRequestId,
                topN: topN !== undefined ? Number(topN) : undefined,
            });

            return this.sendSuccess(res, "Quotations evaluated and compared successfully", response);
        } catch (error) {
            next(error);
        }
    };

    chat = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            const role = req.user?.role;
            const { message, serviceRequestId, sessionId } = req.body;

            const contextFeature = req.subscription?.features?.find((f) => f.code === "ai_context_length");
            const sessionsFeature = req.subscription?.features?.find((f) => f.code === "ai_sessions_limit");
            const tokenFeature = req.subscription?.features?.find((f) => f.code === "ai_assistant_access");

            let tokenLimit: number | undefined = undefined;
            if (tokenFeature) {
                if (tokenFeature.limitValue !== null && tokenFeature.limitValue !== undefined) {
                    tokenLimit = tokenFeature.limitValue;
                } else if (tokenFeature.value === "-1") {
                    tokenLimit = -1;
                } else {
                    const parsed = Number(tokenFeature.value);
                    tokenLimit = Number.isFinite(parsed) ? parsed : -1;
                }
            }

            const response = await this._chatUseCase.execute({
                userId: userId!,
                role,
                message,
                serviceRequestId,
                sessionId,
                subscriptionId: req.subscription?.subscriptionId,
                contextLength: contextFeature?.limitValue ?? 6,
                sessionLimit: sessionsFeature?.limitValue ?? undefined,
                tokenLimit,
                tier: req.subscription?.tier,
                planName: req.subscription?.planName,
            });

            return this.sendSuccess(res, "AI agent response generated successfully", response);
        } catch (error) {
            next(error);
        }
    };

    getUsage = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            if (!userId) {
                return this.sendError(res, "Authentication required", 401);
            }

            const tokenFeature = req.subscription?.features?.find((f) => f.code === "ai_assistant_access");
            let tokenLimit: number | undefined = undefined;
            if (tokenFeature) {
                if (tokenFeature.limitValue !== null && tokenFeature.limitValue !== undefined) {
                    tokenLimit = tokenFeature.limitValue;
                } else if (tokenFeature.value === "-1") {
                    tokenLimit = -1;
                } else {
                    const parsed = Number(tokenFeature.value);
                    tokenLimit = Number.isFinite(parsed) ? parsed : -1;
                }
            }

            const usage = this._getAiUsageUseCase
                ? await this._getAiUsageUseCase.execute({
                    userId,
                    subscriptionId: req.subscription?.subscriptionId,
                    tokenLimit,
                    tier: req.subscription?.tier,
                    planName: req.subscription?.planName,
                    periodEnd: req.subscription?.currentPeriodEnd || null,
                })
                : {
                    tokensUsed: 0,
                    limitValue: tokenLimit ?? -1,
                    tokensRemaining: tokenLimit === -1 ? null : tokenLimit,
                    percentUsed: 0,
                    requestsCount: 0,
                    tier: req.subscription?.tier || "FREE",
                    planName: req.subscription?.planName || "Starter",
                    periodEnd: req.subscription?.currentPeriodEnd || null,
                    lastTokens: 0,
                };

            return this.sendSuccess(res, "AI token usage retrieved successfully", usage);
        } catch (error) {
            next(error);
        }
    };

    getHistory = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const sessionId = req.query.sessionId ? String(req.query.sessionId) : undefined;
            const before = req.query.before ? String(req.query.before) : undefined;
            const offset = req.query.offset ? Number(req.query.offset) : undefined;

            const messages = await this._getChatHistoryUseCase.execute({
                userId: userId!,
                limit,
                sessionId,
                before,
                offset,
            });

            const data = AiMessageMapper.toDtoList(messages);

            return this.sendSuccess(res, "Chat history retrieved successfully", data);
        } catch (error) {
            next(error);
        }
    };

    getSessions = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            const sessions = await this._getUserSessionsUseCase.execute({
                userId: userId!,
            });

            const data = AiSessionMapper.toDtoList(sessions);
            return this.sendSuccess(res, "Chat sessions retrieved successfully", data);
        } catch (error) {
            next(error);
        }
    };

    createSession = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            const { title } = req.body;
            const sessionsFeature = req.subscription?.features?.find((f) => f.code === "ai_sessions_limit");

            const session = await this._createSessionUseCase.execute({
                userId: userId!,
                title,
                sessionLimit: sessionsFeature?.limitValue ?? undefined,
            });

            const data = AiSessionMapper.toDto(session);
            return this.sendSuccess(res, "Chat session created successfully", data, 201);
        } catch (error) {
            next(error);
        }
    };

    deleteSession = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

            await this._deleteSessionUseCase.execute({
                userId: userId!,
                sessionId: id,
            });

            return this.sendSuccess(res, "Chat session deleted successfully", null);
        } catch (error) {
            next(error);
        }
    };

    getTopProviders = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const data = await this._getTopProvidersUseCase.execute();
            return this.sendSuccess(res, "Top providers retrieved successfully", data);
        } catch (error) {
            next(error);
        }
    };

    getTopDemandedServices = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            const categoryId = req.query.categoryId as string | undefined;
            const limit = req.query.limit ? Number(req.query.limit) : 10;

            const response = await this._getTopDemandedServicesUseCase.execute({
                userId,
                categoryId,
                limit,
            });

            return this.sendSuccess(res, "Top demanded services retrieved successfully", response);
        } catch (error) {
            next(error);
        }
    };
}
