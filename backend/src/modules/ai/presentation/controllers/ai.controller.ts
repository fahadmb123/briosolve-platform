import { BaseController } from "../../../../shared/base/controller/baseController";
import type { NextFunction, Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { CompareQuotationsRequestDto } from "../../application/dtos/request/compare-quotations.request.dto";
import { CompareQuotationsResponseDto } from "../../application/dtos/response/compare-quotations.response.dto";
import { ProcessChatMessageRequestDto } from "../../application/dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../application/dtos/response/chat-with-ai.response.dto";

export class AiController extends BaseController {
    constructor(
        private readonly _compareQuotationsUseCase: IUseCase<CompareQuotationsRequestDto, CompareQuotationsResponseDto>,
        private readonly _processChatMessageUseCase: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>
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
            const rawMessage = req.body.message ?? req.body.content ?? req.body.body?.message ?? req.body.body?.content;
            const serviceRequestId = req.body.serviceRequestId ?? req.body.body?.serviceRequestId;

            if (!rawMessage || typeof rawMessage !== "string" || !rawMessage.trim()) {
                throw new ApplicationError("INVALID_INPUT", "Message is required", "VALIDATION");
            }

            const response = await this._processChatMessageUseCase.execute({
                userId: userId!,
                message: rawMessage.trim(),
                serviceRequestId,
            });

            return this.sendSuccess(res, "AI agent response generated successfully", response);
        } catch (error) {
            next(error);
        }
    };
}
