import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IQuotationRepository } from "../../../domain/repositories/IQuotationRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { IServiceRequestRepository } from "../../../../service-request/domain/repositories/IServiceRequestRepository";
import { UpdateQuotationInputDto } from "../../dtos/request/update-quotation.dto";
import { QuotationResponseDto } from "../../dtos/response/quotation-response.dto";
import { QuotationMapper } from "../../mappers/quotation.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class UpdateQuotationUseCase implements IUseCase<UpdateQuotationInputDto, QuotationResponseDto> {
    constructor(
        private readonly _quotationRepository: IQuotationRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: UpdateQuotationInputDto): Promise<QuotationResponseDto> {
        if (!input.providerUserId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.QUOTATION_SUBMISSION.PROVIDER_USER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const providerProfile = await this._providerRepository.findProfileByUserId(input.providerUserId);
        if (!providerProfile) {
            throw new ApplicationError(ERROR_CODES.PROVIDER_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const existingQuote = await this._quotationRepository.findById(input.quotationId);
        if (!existingQuote) {
            throw new ApplicationError(ERROR_CODES.QUOTATION_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.QUOTATION_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (existingQuote.provider_id !== providerProfile.id) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.QUOTATION_SUBMISSION.YOU_ARE_NOT_AUTHORIZED_TO_EDIT_THIS_QUOTATION, ERROR_KINDS.AUTHORIZATION);
        }

        if (existingQuote.status !== APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.PENDING) {
            throw new ApplicationError(
                ERROR_CODES.CANNOT_EDIT,
                `Only PENDING quotations can be modified. Current status is ${existingQuote.status}.`,
                ERROR_KINDS.VALIDATION
            );
        }

        const serviceRequest = await this._serviceRequestRepository.findById(existingQuote.service_request_id);
        if (!serviceRequest) {
            throw new ApplicationError(ERROR_CODES.REQUEST_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.SERVICE_REQUEST_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ACCEPTED || serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.IN_PROGRESS) {
            throw new ApplicationError(ERROR_CODES.REQUEST_ACCEPTED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_ALREADY_BEEN_ACCEPTED_A, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.COMPLETED) {
            throw new ApplicationError(ERROR_CODES.REQUEST_COMPLETED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_ALREADY_BEEN_COMPLETED__2, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.EXPIRED) {
            throw new ApplicationError(ERROR_CODES.REQUEST_EXPIRED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_EXPIRED_AND_QUOTATIONS_, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.CANCELLED) {
            throw new ApplicationError(ERROR_CODES.REQUEST_CANCELLED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_BEEN_CANCELLED_AND_QUOT, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.CLOSED) {
            throw new ApplicationError(ERROR_CODES.REQUEST_CLOSED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_BEEN_CLOSED_VIA_DIAGNOS_2, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status !== APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.PENDING && serviceRequest.status !== APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ACTIVE) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, ERROR_MESSAGES.QUOTATION_SUBMISSION.CANNOT_UPDATE_QUOTATION_ON_A_SERVICE_REQUEST_THA, ERROR_KINDS.VALIDATION);
        }

        const { providerUserId, quotationId, ...updateData } = input;
        const updated = await this._quotationRepository.update(quotationId, updateData);

        if (!updated) {
            throw new ApplicationError(ERROR_CODES.UPDATE_FAILED, ERROR_MESSAGES.QUOTATION_SUBMISSION.FAILED_TO_UPDATE_QUOTATION, ERROR_KINDS.INTERNAL);
        }

        if (this._createNotificationUseCase) {
            try {
                const serviceRequest = await this._serviceRequestRepository.findById(existingQuote.service_request_id);
                if (serviceRequest?.customer_id) {
                    await this._createNotificationUseCase.execute({
                        recipientId: serviceRequest.customer_id,
                        type: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.INFO,
                        title_code: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_UPDATED,
                        title: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_UPDATED_2,
                        message: `A provider updated their quotation to ₹${updated.amount} for "${serviceRequest.title}".`
                    });
                }
            } catch {
                return QuotationMapper.toResponseDto(updated);
            }
        }

        return QuotationMapper.toResponseDto(updated);
    }
}
