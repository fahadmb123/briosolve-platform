import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { SubmitQuotationInputDto } from "../../application/dtos/request/submit-quotation.dto";
import { QuotationResponseDto } from "../../application/dtos/response/quotation-response.dto";
import { GetProviderQuotationsInputDto } from "../../application/dtos/request/get-provider-quotations.dto";
import { ProviderQuotationsResponseDto } from "../../application/dtos/response/provider-quotations-response.dto";
import { UpdateQuotationInputDto } from "../../application/dtos/request/update-quotation.dto";
import { GetRequestQuotationsInputDto } from "../../application/dtos/request/get-request-quotations.dto";
import { RequestQuotationsResponseDto } from "../../application/dtos/response/request-quotations-response.dto";
import { AcceptQuotationInputDto } from "../../application/dtos/request/accept-quotation.dto";
import { AcceptQuotationResponseDto } from "../../application/dtos/response/accept-quotation-response.dto";
import { RejectQuotationInputDto } from "../../application/dtos/request/reject-quotation.dto";
import { RejectQuotationResponseDto } from "../../application/dtos/response/reject-quotation-response.dto";
import { SORT_ORDERS } from "../../../../shared/constants/http";
import { USER_ROLES } from "../../../../shared/constants/domain";

export class QuotationController extends BaseController {
    constructor(
        private readonly _submitQuotationUseCase: IUseCase<SubmitQuotationInputDto, QuotationResponseDto>,
        private readonly _getProviderQuotationsUseCase: IUseCase<GetProviderQuotationsInputDto, ProviderQuotationsResponseDto>,
        private readonly _updateQuotationUseCase: IUseCase<UpdateQuotationInputDto, QuotationResponseDto>,
        private readonly _getRequestQuotationsUseCase: IUseCase<GetRequestQuotationsInputDto, RequestQuotationsResponseDto>,
        private readonly _acceptQuotationUseCase: IUseCase<AcceptQuotationInputDto, AcceptQuotationResponseDto>,
        private readonly _rejectQuotationUseCase: IUseCase<RejectQuotationInputDto, RejectQuotationResponseDto>
    ) {
        super();
    }

    submitQuotation = async (req: Request, res: Response) => {
        const providerUserId = req.user?.userId;

        const response = await this._submitQuotationUseCase.execute({
            ...req.body,
            providerUserId
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.QUOTATION_SUBMISSION.SUBMITTED, response, 201);
    };

    getMyQuotations = async (req: Request, res: Response) => {
        const providerUserId = req.user?.userId;

        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const status = (req.query.status as string) || typeof SORT_ORDERS.ALL;
        const sortBy = (req.query.sortBy as typeof SORT_ORDERS.NEWEST | typeof SORT_ORDERS.OLDEST) || typeof SORT_ORDERS.NEWEST;

        const response = await this._getProviderQuotationsUseCase.execute({
            providerUserId: providerUserId!,
            page,
            limit,
            status,
            sortBy
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.QUOTATION_SUBMISSION.FETCHED, response, 200);
    };

    updateQuotation = async (req: Request, res: Response) => {
        const providerUserId = req.user?.userId;
        const quotationId = String(req.params.id);

        const response = await this._updateQuotationUseCase.execute({
            ...req.body,
            quotationId,
            providerUserId: providerUserId!
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.QUOTATION_SUBMISSION.UPDATED, response, 200);
    };

    getRequestQuotations = async (req: Request, res: Response) => {
        const userId = req.user?.userId;
        const userRole = req.user?.role || typeof USER_ROLES.CUSTOMER;
        const serviceRequestId = String(req.params.serviceRequestId);

        const response = await this._getRequestQuotationsUseCase.execute({
            serviceRequestId,
            userId: userId!,
            userRole
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.QUOTATION_SUBMISSION.FETCHED_QUOTATIONS, response, 200);
    };

    acceptQuotation = async (req: Request, res: Response) => {
        const customerUserId = req.user?.userId;
        const quotationId = String(req.params.id);

        const response = await this._acceptQuotationUseCase.execute({
            quotationId,
            customerUserId: customerUserId!
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.QUOTATION_SUBMISSION.QUOTATION_ACCEPTED, response, 200);
    };

    rejectQuotation = async (req: Request, res: Response) => {
        const customerUserId = req.user?.userId;
        const quotationId = String(req.params.id);
        const reason = req.body?.reason;

        const response = await this._rejectQuotationUseCase.execute({
            quotationId,
            customerUserId: customerUserId!,
            reason
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.QUOTATION_SUBMISSION.QUOTATION_DECLINED, response, 200);
    };
}
