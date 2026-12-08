import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreateServiceRequestInputDto } from "../../application/dtos/request/create-service-request.dto";
import { UpdateServiceRequestDto } from "../../application/dtos/request/update-service-request.dto";
import { ReopenServiceRequestInputDto } from "../../application/dtos/request/reopen-service-request.dto";
import {
    ServiceRequestResponseDto,
    ServiceRequestDetailsDto,
    GetCustomerRequestsOutputDto,
    GetProviderRequestsOutputDto
} from "../../application/dtos/response/service-request.dto";
import { GetCustomerServiceRequestsInputDto } from "../../application/use-cases/queries/getCustomerServiceRequests.useCase";
import { GetProviderServiceRequestsInputDto } from "../../application/use-cases/queries/getProviderServiceRequests.useCase";
import { CancelServiceRequestInputDto } from "../../application/use-cases/lifecycle/cancelServiceRequest.useCase";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS, SORT_ORDERS } from "../../../../shared/constants/http";

export class ServiceRequestController extends BaseController {
    constructor(
        private readonly _createServiceRequestUseCase: IUseCase<CreateServiceRequestInputDto, ServiceRequestResponseDto>,
        private readonly _getCustomerServiceRequestsUseCase: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
        private readonly _cancelServiceRequestUseCase: IUseCase<CancelServiceRequestInputDto, ServiceRequestResponseDto>,
        private readonly _updateServiceRequestUseCase: IUseCase<UpdateServiceRequestDto, ServiceRequestDetailsDto>,
        private readonly _getProviderServiceRequestsUseCase: IUseCase<GetProviderServiceRequestsInputDto, GetProviderRequestsOutputDto>,
        private readonly _reopenServiceRequestUseCase: IUseCase<ReopenServiceRequestInputDto, ServiceRequestResponseDto>
    ) {
        super();
    }

    createServiceRequest = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        if (!customerId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const response = await this._createServiceRequestUseCase.execute({
            ...req.body,
            customerId
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_REQUEST.SERVICE_REQUEST_CREATED_SUCCESSFULLY, response, 201);
    };

    getMyServiceRequests = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        if (!customerId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = req.query.search as string | undefined;
        const status = req.query.status as string | undefined;
        const sortBy = req.query.sortBy as typeof SORT_ORDERS.NEWEST | typeof SORT_ORDERS.OLDEST | undefined;

        const response = await this._getCustomerServiceRequestsUseCase.execute({
            customerId,
            page,
            limit,
            search,
            status,
            sortBy
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_REQUEST.CUSTOMER_SERVICE_REQUESTS_RETRIEVED_SUCCESSFULLY, response, 200);
    };

    getProviderServiceRequests = async (req: Request, res: Response) => {
        const userId = req.user?.userId;
        if (!userId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.PROVIDER_USER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = req.query.search as string | undefined;
        const status = req.query.status as string | undefined;
        const urgency = req.query.urgency as string | undefined;
        const budgetType = req.query.budgetType as string | undefined;
        const sortBy = req.query.sortBy as typeof SORT_ORDERS.NEWEST | typeof SORT_ORDERS.URGENT | typeof SORT_ORDERS.BUDGET_HIGH | undefined;

        const response = await this._getProviderServiceRequestsUseCase.execute({
            userId,
            page,
            limit,
            search,
            status,
            urgency,
            budgetType,
            sortBy
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_REQUEST.PROVIDER_SERVICE_REQUESTS_RETRIEVED_SUCCESSFULLY, response, 200);
    };

    updateServiceRequest = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        if (!customerId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const requestId = req.params.id as string;
        const response = await this._updateServiceRequestUseCase.execute({
            ...req.body,
            id: requestId,
            customerId,
            imageUrls: req.body.images
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_REQUEST.SERVICE_REQUEST_UPDATED_SUCCESSFULLY, response, 200);
    };

    cancelServiceRequest = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        if (!customerId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const requestId = req.params.id as string;
        const response = await this._cancelServiceRequestUseCase.execute({
            customerId,
            requestId
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_REQUEST.SERVICE_REQUEST_CANCELLED_SUCCESSFULLY, response, 200);
    };

    reopenServiceRequest = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        if (!customerId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const requestId = req.params.id as string;
        const response = await this._reopenServiceRequestUseCase.execute({
            ...req.body,
            requestId,
            customerId
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_REQUEST.SERVICE_REQUEST_REOPENED_SUCCESSFULLY, response, 200);
    };
}
