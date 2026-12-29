import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IVerificationDocumentRepository } from "../../../domain/repositories/IVerificationDocumentRepository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { logger } from "../../../../../shared/logger/logger";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export interface UpdateKycStatusInput {
    providerId: string;
    status: "APPROVED" | "REJECTED";
    rejectionReason?: string;
    documentId: string;
}

export class UpdateKycStatusUseCase implements IUseCase<UpdateKycStatusInput, void> {
    constructor(
        private readonly _verificationDocumentRepository: IVerificationDocumentRepository,
        private readonly _createNotificationUseCase: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: UpdateKycStatusInput): Promise<void> {
        if (!input.providerId) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.KYC_VERIFICATION.PROVIDER_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);

        if (input.status !== APPLICATION_CONSTANTS.KYC_VERIFICATION.APPROVED && input.status !== APPLICATION_CONSTANTS.KYC_VERIFICATION.REJECTED) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.KYC_VERIFICATION.INVALID_KYC_STATUS, ERROR_KINDS.VALIDATION);

        if (input.status === APPLICATION_CONSTANTS.KYC_VERIFICATION.REJECTED && !input.rejectionReason?.trim()) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.KYC_VERIFICATION.REJECTION_REASON_IS_REQUIRED_WHEN_REJECTING_A_DO, ERROR_KINDS.VALIDATION);

        const profileId = await this._verificationDocumentRepository.resolveProviderProfileId(input.providerId);
        const userId = await this._verificationDocumentRepository.resolveProviderUserId(input.providerId);

        await this._verificationDocumentRepository.updateDocumentStatus({
            documentId: input.documentId,
            status: input.status,
            rejectionReason: input.status === APPLICATION_CONSTANTS.KYC_VERIFICATION.REJECTED ? input.rejectionReason || APPLICATION_CONSTANTS.KYC_VERIFICATION.VERIFICATION_REJECTED : null,
        });

        const allDocs = await this._verificationDocumentRepository.findByProviderId(profileId);

        const hasIdentityApproved = allDocs.some((d) => d.document_type === APPLICATION_CONSTANTS.KYC_VERIFICATION.IDENTITY && d.status === APPLICATION_CONSTANTS.KYC_VERIFICATION.APPROVED);
        const hasCertificateApproved = allDocs.some((d) => d.document_type === APPLICATION_CONSTANTS.KYC_VERIFICATION.CERTIFICATE && d.status === APPLICATION_CONSTANTS.KYC_VERIFICATION.APPROVED);
        const bothApproved = hasIdentityApproved && hasCertificateApproved;
        const allRejected = allDocs.length > 0 && allDocs.every((d) => d.status === APPLICATION_CONSTANTS.KYC_VERIFICATION.REJECTED);

        const newKycStatus = bothApproved
            ? APPLICATION_CONSTANTS.KYC_VERIFICATION.APPROVED
            : allRejected
            ? APPLICATION_CONSTANTS.KYC_VERIFICATION.REJECTED
            : allDocs.length > 0
            ? APPLICATION_CONSTANTS.KYC_VERIFICATION.PENDING
            : APPLICATION_CONSTANTS.KYC_VERIFICATION.NOT_SUBMITTED;

        await this._verificationDocumentRepository.updateProviderKycStatus(profileId, newKycStatus);

        const isApproved = input.status === APPLICATION_CONSTANTS.KYC_VERIFICATION.APPROVED;

        const notification = {
            recipientId: userId,
            type: isApproved ? APPLICATION_CONSTANTS.KYC_VERIFICATION.SUCCESS : APPLICATION_CONSTANTS.KYC_VERIFICATION.ERROR,
            title_code: isApproved ? APPLICATION_CONSTANTS.KYC_VERIFICATION.KYC_APPROVED : APPLICATION_CONSTANTS.KYC_VERIFICATION.KYC_REJECTED,
            title: isApproved ? APPLICATION_CONSTANTS.KYC_VERIFICATION.KYC_VERIFICATION_APPROVED : APPLICATION_CONSTANTS.KYC_VERIFICATION.KYC_VERIFICATION_REJECTED,
            message: isApproved
                ? (bothApproved
                    ? APPLICATION_CONSTANTS.KYC_VERIFICATION.YOUR_KYC_VERIFICATION_IS_COMPLETE_AND_YOUR_PROVI
                    : APPLICATION_CONSTANTS.KYC_VERIFICATION.YOUR_KYC_VERIFICATION_DOCUMENT_HAS_BEEN_APPROVED)
                : input.rejectionReason || APPLICATION_CONSTANTS.KYC_VERIFICATION.YOUR_KYC_VERIFICATION_DOCUMENT_WAS_REJECTED,
        } ;

        try {
            await this._createNotificationUseCase.execute(notification);
        } catch (error) {
            logger.error(
                { err: error, userId },
                APPLICATION_CONSTANTS.KYC_VERIFICATION.FAILED_TO_CREATE_KYC_STATUS_NOTIFICATION,
            );
        }
    }
}
