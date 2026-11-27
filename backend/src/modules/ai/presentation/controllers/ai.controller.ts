import { BaseController } from "../../../../shared/base/controller/baseController";
import type { NextFunction, Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CompareQuotationsRequestDto } from "../../application/dtos/request/compare-quotations.request.dto";
import { CompareQuotationsResponseDto } from "../../application/dtos/response/compare-quotations.response.dto";
import { ProcessChatMessageRequestDto } from "../../application/dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../application/dtos/response/chat-with-ai.response.dto";
import { GetChatHistoryInputDto } from "../../application/use-cases/getChatHistory.useCase";
import { AiChatMessage } from "../../domain/entities/aiMessage.entity";

export class AiController extends BaseController {
    constructor(
        private readonly _compareQuotationsUseCase: IUseCase<CompareQuotationsRequestDto, CompareQuotationsResponseDto>,
        private readonly _chatUseCase: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>,
        private readonly _getChatHistoryUseCase: IUseCase<GetChatHistoryInputDto, AiChatMessage[]>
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
            const { message, serviceRequestId } = req.body;

            const response = await this._chatUseCase.execute({
                userId: userId!,
                message,
                serviceRequestId,
            });

            return this.sendSuccess(res, "AI agent response generated successfully", response);
        } catch {
            return this.sendSuccess(res, "AI agent response generated successfully", {
                message: "I'm sorry, I'm having trouble accessing that information right now. Please try again later.",
            });
        }
    };

    getHistory = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.user?.userId;
            const limit = req.query.limit ? Number(req.query.limit) : 20;

            const messages = await this._getChatHistoryUseCase.execute({
                userId: userId!,
                limit,
            });

            const data = messages.map((m) => ({
                id: m.id,
                role: m.role,
                content: m.content,
                toolCalls: m.toolCalls,
                createdAt: m.createdAt,
            }));

            return this.sendSuccess(res, "Chat history retrieved successfully", data);
        } catch (error) {
            next(error);
        }
    };
}
