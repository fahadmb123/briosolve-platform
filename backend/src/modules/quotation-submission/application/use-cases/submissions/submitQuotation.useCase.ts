import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IQuotationRepository } from "../../../domain/repositories/IQuotationRepository";
import { IServiceRequestRepository } from "../../../../service-request/domain/repositories/IServiceRequestRepository";
import { IServiceRequestProviderRepository } from "../../../../service-request/domain/repositories/IServiceRequestProviderRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { SubmitQuotationInputDto } from "../../dtos/request/submit-quotation.dto";
import { QuotationResponseDto } from "../../dtos/response/quotation-response.dto";
import { QuotationMapper } from "../../mappers/quotation.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class SubmitQuotationUseCase implements IUseCase<SubmitQuotationInputDto, QuotationResponseDto> {
    constructor(
        private readonly _quotationRepository: IQuotationRepository,
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _serviceRequestProviderRepository: IServiceRequestProviderRepository,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: SubmitQuotationInputDto): Promise<QuotationResponseDto> {
        const providerProfile = await this._providerRepository.findProfileByUserId(input.providerUserId);
        if (!providerProfile) {
            throw new ApplicationError(ERROR_CODES.PROVIDER_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const serviceRequest = await this._serviceRequestRepository.findById(input.serviceRequestId);
        if (!serviceRequest) {
            throw new ApplicationError(ERROR_CODES.REQUEST_NOT_FOUND, ERROR_MESSAGES.QUOTATION_SUBMISSION.SERVICE_REQUEST_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ACCEPTED || serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.IN_PROGRESS) {
            throw new ApplicationError(ERROR_CODES.REQUEST_ACCEPTED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_ALREADY_BEEN_ACCEPTED_B, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.COMPLETED) {
            throw new ApplicationError(ERROR_CODES.REQUEST_COMPLETED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_ALREADY_BEEN_COMPLETED_, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.EXPIRED) {
            throw new ApplicationError(ERROR_CODES.REQUEST_EXPIRED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_EXPIRED_AND_IS_NO_LONGE, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.CANCELLED) {
            throw new ApplicationError(ERROR_CODES.REQUEST_CANCELLED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_BEEN_CANCELLED_AND_IS_N, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.CLOSED) {
            throw new ApplicationError(ERROR_CODES.REQUEST_CLOSED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_BEEN_CLOSED_VIA_DIAGNOS, ERROR_KINDS.CONFLICT);
        }

        if (serviceRequest.status !== APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.PENDING && serviceRequest.status !== APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ACTIVE) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, ERROR_MESSAGES.QUOTATION_SUBMISSION.CANNOT_QUOTE_ON_A_NON_ACTIVE_SERVICE_REQUEST, ERROR_KINDS.VALIDATION);
        }

        const allExistingQuotes = await this._quotationRepository.findByServiceRequestId(input.serviceRequestId);
        const acceptedQuote = allExistingQuotes.find((q) => q.status === APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.ACCEPTED);
        if (acceptedQuote) {
            throw new ApplicationError(ERROR_CODES.REQUEST_ACCEPTED, ERROR_MESSAGES.QUOTATION_SUBMISSION.THIS_SERVICE_REQUEST_HAS_ALREADY_BEEN_ACCEPTED_B, ERROR_KINDS.CONFLICT);
        }

        const existingQuote = await this._quotationRepository.findByRequestIdAndProviderId(
            input.serviceRequestId,
            providerProfile.id
        );
        if (existingQuote) {
            throw new ApplicationError(ERROR_CODES.ALREADY_QUOTED, ERROR_MESSAGES.QUOTATION_SUBMISSION.YOU_HAVE_ALREADY_SUBMITTED_A_QUOTATION_FOR_THIS_, ERROR_KINDS.CONFLICT);
        }

        const created = await this._quotationRepository.create({
            ...input,
            providerId: providerProfile.id
        });

        if (!created) {
            throw new ApplicationError(ERROR_CODES.CREATION_FAILED, ERROR_MESSAGES.QUOTATION_SUBMISSION.FAILED_TO_CREATE_QUOTATION_RECORD, ERROR_KINDS.INTERNAL);
        }

        await this._serviceRequestProviderRepository.updateStatus(
            input.serviceRequestId,
            providerProfile.id,
            APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.QUOTED
        );

        if (this._createNotificationUseCase) {
            try {
                
                await this._createNotificationUseCase.execute({
                    recipientId: serviceRequest.customer_id,
                    type: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.INFO,
                    title_code: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.NEW_QUOTATION,
                    title: APPLICATION_CONSTANTS.QUOTATION_SUBMISSION.NEW_QUOTATION_RECEIVED,
                    message: `A provider submitted a quotation of ₹${input.amount} for "${serviceRequest.title}".`
                });
            } catch {
                return QuotationMapper.toResponseDto(created);
            }
        }

        return QuotationMapper.toResponseDto(created);
    }
}
