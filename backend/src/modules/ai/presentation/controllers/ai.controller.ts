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
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";
import { AiChatSession } from "../../domain/entities/aiSession.entity";
import { AiMessageMapper } from "../../application/mappers/aiMessage.mapper";
import { AiSessionMapper } from "../../application/mappers/aiSession.mapper";
import { aiUsageRepository } from "../../../subscription/infrastructure/composition/repositories";
import { logger } from "../../../../shared/logger/logger";

export class AiController extends BaseController {
    constructor(
        private readonly _compareQuotationsUseCase: IUseCase<CompareQuotationsRequestDto, CompareQuotationsResponseDto>,
        private readonly _chatUseCase: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>,
        private readonly _getChatHistoryUseCase: IUseCase<GetChatHistoryInputDto, AiChatMessage[]>,
        private readonly _createSessionUseCase: IUseCase<CreateAiChatSessionInputDto, AiChatSession>,
        private readonly _getUserSessionsUseCase: IUseCase<GetUserAiChatSessionsInputDto, AiChatSession[]>,
        private readonly _deleteSessionUseCase: IUseCase<DeleteAiChatSessionInputDto, void>,
        private readonly _getTopProvidersUseCase: IUseCase<void, TopProvidersResponseDto>,
        private readonly _getTopDemandedServicesUseCase: IUseCase<GetTopDemandedServicesInputDto, GetTopDemandedServicesResponseDto>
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

    chat = async (req: Request, res: Response, _next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            const role = req.user?.role;
            const { message, serviceRequestId, sessionId } = req.body;

            const response = await this._chatUseCase.execute({
                userId: userId!,
                role,
                message,
                serviceRequestId,
                sessionId,
            });

            if (userId) {
                const usedTokens = Math.max(15, Math.ceil(((message?.length || 0) + (response.message?.length || 0)) / 3));
                await aiUsageRepository.recordUsage({
                    userId,
                    subscriptionId: req.subscription?.subscriptionId,
                    featureCode: "ai_assistant_access",
                    tokensUsed: usedTokens,
                    periodStart: new Date(),
                    periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                }).catch((err) => {
                    logger.warn({ err }, "Failed to record AI token usage");
                });
            }

            return this.sendSuccess(res, "AI agent response generated successfully", response);
        } catch (error) {
            logger.error({ error }, "AiController.chat unhandled exception");
            return this.sendSuccess(res, "AI agent response generated successfully", {
                message: "I'm sorry, I'm having trouble accessing that information right now. Please try again later.",
            });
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
            if (sessionsFeature && sessionsFeature.limitValue && sessionsFeature.limitValue > 0) {
                const existingSessions = await this._getUserSessionsUseCase.execute({
                    userId: userId!,
                });
                if (existingSessions.length >= sessionsFeature.limitValue) {
                    return res.status(403).json({
                        success: false,
                        code: "SESSION_LIMIT_EXCEEDED",
                        message: `You have reached the maximum allowed AI chat sessions (${sessionsFeature.limitValue}). Please delete an older session or upgrade your plan.`,
                        limitValue: sessionsFeature.limitValue,
                        currentCount: existingSessions.length
                    });
                }
            }

            const session = await this._createSessionUseCase.execute({
                userId: userId!,
                title,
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
