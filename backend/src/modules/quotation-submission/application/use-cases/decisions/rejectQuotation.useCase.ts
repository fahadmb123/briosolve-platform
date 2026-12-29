import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IQuotationRepository } from "../../../domain/repositories/IQuotationRepository";
import { IServiceRequestRepository } from "../../../../service-request/domain/repositories/IServiceRequestRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { RejectQuotationInputDto } from "../../dtos/request/reject-quotation.dto";
import { RejectQuotationResponseDto } from "../../dtos/response/reject-quotation-response.dto";
import { QuotationMapper } from "../../mappers/quotation.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class RejectQuotationUseCase implements IUseCase<RejectQuotationInputDto, RejectQuotationResponseDto> {
    constructor(
        private readonly _quotationRepository: IQuotationRepository,
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: RejectQuotationInputDto): Promise<RejectQuotationResponseDto> {
        const quotation = await this._quotationRepository.findById(input.quotationId);
        if (!quotation) {
            throw new ApplicationError(ERROR_CODES.QUOTATION_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.QUOTATION_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (quotation.status !== APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.PENDING) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, `Cannot decline a quotation that is ${quotation.status}`, ERROR_KINDS.VALIDATION);
        }

        const serviceRequest = await this._serviceRequestRepository.findById(quotation.service_request_id);
        if (!serviceRequest) {
            throw new ApplicationError(ERROR_CODES.REQUEST_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.SERVICE_REQUEST_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (serviceRequest.customer_id !== input.customerUserId) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.QUOTATION_SUBMISSION.YOU_ARE_NOT_AUTHORIZED_TO_DECLINE_QUOTATIONS_FOR, ERROR_KINDS.AUTHENTICATION);
        }

        const resolvedReason = input.reason && input.reason.trim() ? input.reason.trim() : APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.DECLINED_BY_CUSTOMER;

        await this._quotationRepository.update(quotation.id, {
            status: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.REJECTED,
            rejectionReason: resolvedReason
        });

        if (this._createNotificationUseCase) {
            const providerProfile = await this._providerRepository.findById(quotation.provider_id);

            if (providerProfile) {
                await this._createNotificationUseCase.execute({
                    recipientId: providerProfile.user_id,
                    type: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_REJECTED,
                    title: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_DECLINED,
                    title_code: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_REJECTED,
                    message: `The customer declined your quotation for "${serviceRequest.title}". Reason: ${resolvedReason}`
                }).catch(() => null);
            }
        }

        return QuotationMapper.toRejectQuotationResponseDto(
            quotation.id,
            APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.REJECTED
        );
    }
}
