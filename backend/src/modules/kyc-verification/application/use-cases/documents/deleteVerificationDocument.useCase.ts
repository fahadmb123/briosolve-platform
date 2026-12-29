import { IVerificationDocumentRepository } from "../../../domain/repositories/IVerificationDocumentRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

interface DeleteVerificationInputDto {
    id: string;
    userId: string;
}

export class DeleteVerificationDocumentUseCase implements IUseCase<DeleteVerificationInputDto, boolean> {
    constructor(
        private readonly _verificationDocumentRepository: IVerificationDocumentRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _imageUploadService: ImageUploadService
    ) {}

    async execute(input: DeleteVerificationInputDto): Promise<boolean> {
        const provider = await this._providerRepository.findById(input.userId);
        if (!provider) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.KYC_VERIFICATION.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const existingDoc = await this._verificationDocumentRepository.findById(input.id);
        if (!existingDoc) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.KYC_VERIFICATION.VERIFICATION_DOCUMENT_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (existingDoc.provider_id !== provider.id) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.KYC_VERIFICATION.UNAUTHORIZED_ACCESS_TO_DOCUMENT, ERROR_KINDS.AUTHORIZATION);
        }

        if (existingDoc.files && existingDoc.files.length > 0) {
            await Promise.all(
                existingDoc.files.map((file) => this._imageUploadService.deleteImageByUrl(file.file_url).catch(() => {}))
            );
        }

        const deleted = await this._verificationDocumentRepository.deleteDocument(input.id);
        if (!deleted) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.KYC_VERIFICATION.FAILED_TO_DELETE_VERIFICATION_DOCUMENT, ERROR_KINDS.INTERNAL);
        }

        return true;
    }
}
