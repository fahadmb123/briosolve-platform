import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IServiceRequestRepository } from "../../../domain/repositories/IServiceRequestRepository";
import { IServiceRequestProviderRepository } from "../../../domain/repositories/IServiceRequestProviderRepository";
import { ServiceRequestResponseDto } from "../../dtos/response/service-request.dto";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ServiceRequestMapper } from "../../mappers/serviceRequest.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { CreateBulkNotificationRequestDto } from "../../../../notification/application/dtos/request/create-bulk-notifications.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { logger } from "../../../../../shared/logger/logger";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export interface CancelServiceRequestInputDto {
    customerId: string;
    requestId: string;
}

export class CancelServiceRequestUseCase implements IUseCase<CancelServiceRequestInputDto, ServiceRequestResponseDto> {
    constructor(
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _createNotificationUseCase: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>,
        private readonly _createBulkNotificationUseCase: IUseCase<CreateBulkNotificationRequestDto, NotificationResponseDto[]>,
        private readonly _serviceRequestProviderRepository: IServiceRequestProviderRepository
    ) {}

    async execute(input: CancelServiceRequestInputDto): Promise<ServiceRequestResponseDto> {
        if (!input.customerId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }
        if (!input.requestId) {
            throw new ApplicationError(ERROR_CODES.VALIDATION, ERROR_MESSAGES.SERVICE_REQUEST.REQUEST_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        }

        const cancelled = await this._serviceRequestRepository.cancel(input.requestId, input.customerId);
        if (!cancelled) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_REQUEST.SERVICE_REQUEST_NOT_FOUND_OR_CANNOT_BE_CANCELLED, ERROR_KINDS.NOT_FOUND);
        }

        const customerNotification: CreateNotificationRequestDto = {
            recipientId: input.customerId,
            type: APPLICATION_CONSTANTS.SERVICE_REQUEST.INFO,
            title_code: APPLICATION_CONSTANTS.SERVICE_REQUEST.SERVICE_REQUEST_CANCELLED,
            title: APPLICATION_CONSTANTS.SERVICE_REQUEST.SERVICE_REQUEST_CANCELLED_2,
            message: `Your service request "${cancelled.title}" has been cancelled.`
        };

        try {
            await this._createNotificationUseCase.execute(customerNotification);
        } catch (error) {
            logger.error(
                { err: error, customerId: input.customerId, requestId: input.requestId },
                APPLICATION_CONSTANTS.SERVICE_REQUEST.FAILED_TO_CREATE_SERVICE_REQUEST_CANCELLATION_NO
            );
        }

        try {
            const matchedProviders = await this._serviceRequestProviderRepository.findByServiceRequestId(input.requestId);
            const providerUserIds = matchedProviders
                .map((p) => p.provider?.user_id)
                .filter((uid): uid is string => Boolean(uid));

            if (providerUserIds.length > 0) {
                const bulkNotification: CreateBulkNotificationRequestDto = {
                    recipientIds: providerUserIds,
                    title: APPLICATION_CONSTANTS.SERVICE_REQUEST.SERVICE_REQUEST_CANCELLED_2,
                    title_code: APPLICATION_CONSTANTS.SERVICE_REQUEST.SERVICE_REQUEST_CANCELLED,
                    message: `Service request "${cancelled.title}" has been cancelled by the customer.`,
                    type: APPLICATION_CONSTANTS.SERVICE_REQUEST.INFO
                };
                await this._createBulkNotificationUseCase.execute(bulkNotification);
            }
        } catch (error) {
            logger.error(
                { err: error, requestId: input.requestId },
                APPLICATION_CONSTANTS.SERVICE_REQUEST.FAILED_TO_NOTIFY_MATCHED_PROVIDERS_ABOUT_CANCELL
            );
        }

        return ServiceRequestMapper.toDto(cancelled);
    }
}
