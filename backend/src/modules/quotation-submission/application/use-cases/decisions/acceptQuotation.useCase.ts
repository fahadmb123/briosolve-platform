import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IQuotationRepository } from "../../../domain/repositories/IQuotationRepository";
import { IServiceRequestRepository } from "../../../../service-request/domain/repositories/IServiceRequestRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { AcceptQuotationInputDto } from "../../dtos/request/accept-quotation.dto";
import { AcceptQuotationResponseDto } from "../../dtos/response/accept-quotation-response.dto";
import { QuotationMapper } from "../../mappers/quotation.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class AcceptQuotationUseCase implements IUseCase<AcceptQuotationInputDto, AcceptQuotationResponseDto> {
    constructor(
        private readonly _quotationRepository: IQuotationRepository,
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: AcceptQuotationInputDto): Promise<AcceptQuotationResponseDto> {
        const quotation = await this._quotationRepository.findById(input.quotationId);
        if (!quotation) {
            throw new ApplicationError(ERROR_CODES.QUOTATION_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.QUOTATION_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (quotation.status !== APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.PENDING) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, `Cannot accept a quotation that is ${quotation.status}`, ERROR_KINDS.VALIDATION);
        }

        if (quotation.valid_until_date && new Date().getTime() > new Date(quotation.valid_until_date).getTime()) {
            await this._quotationRepository.update(quotation.id, {
                status: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.EXPIRED,
                rejectionReason: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_VALIDITY_EXPIRED
            });
            throw new ApplicationError(ERROR_CODES.QUOTATION_EXPIRED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_QUOTATION_HAS_EXPIRED_AND_CAN_NO_LONGER_BE_, ERROR_KINDS.VALIDATION);
        }

        const serviceRequest = await this._serviceRequestRepository.findById(quotation.service_request_id);
        if (!serviceRequest) {
            throw new ApplicationError(ERROR_CODES.REQUEST_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.SERVICE_REQUEST_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (serviceRequest.customer_id !== input.customerUserId) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.QUOTATION_SUBMISSION.YOU_ARE_NOT_AUTHORIZED_TO_ACCEPT_QUOTATIONS_FOR_, ERROR_KINDS.AUTHENTICATION);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.CANCELLED || serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.EXPIRED || serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.COMPLETED) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, `Cannot accept quotation for a ${serviceRequest.status.toLowerCase()} request`, ERROR_KINDS.VALIDATION);
        }

        await this._quotationRepository.update(quotation.id, {
            status: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ACCEPTED
        });

        const allQuotes = await this._quotationRepository.findByServiceRequestId(quotation.service_request_id);
        const otherQuotes = allQuotes.filter((q) => q.id !== quotation.id && q.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.PENDING);

        for (const other of otherQuotes) {
            await this._quotationRepository.update(other.id, {
                status: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.REJECTED,
                rejectionReason: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ANOTHER_QUOTATION_WAS_ACCEPTED_BY_THE_CUSTOMER
            });
        }

        await this._serviceRequestRepository.updateStatus(serviceRequest.id, APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ACCEPTED);

        if (this._createNotificationUseCase) {
            const acceptedProfile = await this._providerRepository.findById(quotation.provider_id);

            if (acceptedProfile) {
                await this._createNotificationUseCase.execute({
                    recipientId: acceptedProfile.user_id,
                    type: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_ACCEPTED,
                    title: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_ACCEPTED_2,
                    title_code: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_ACCEPTED,
                    message: `Great news! Your quotation of ₹${quotation.amount} for "${serviceRequest.title}" was accepted.`
                }).catch(() => null);
            }

            for (const other of otherQuotes) {
                const otherProfile = await this._providerRepository.findById(other.provider_id);

                if (otherProfile) {
                    await this._createNotificationUseCase.execute({
                        recipientId: otherProfile.user_id,
                        type: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_REJECTED,
                        title: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_UPDATE,
                        title_code: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_REJECTED,
                        message: `Another quotation was accepted for "${serviceRequest.title}". Thank you for your submission.`
                    }).catch(() => null);
                }
            }
        }

        return QuotationMapper.toAcceptQuotationResponseDto(
            quotation.id,
            APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ACCEPTED,
            serviceRequest.id
        );
    }
}
