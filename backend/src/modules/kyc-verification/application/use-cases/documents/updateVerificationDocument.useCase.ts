import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { VerificationDocument } from "../../../domain/entities/verificationDocument.entity";
import { IVerificationDocumentRepository } from "../../../domain/repositories/IVerificationDocumentRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { UpdateVerificationInputDto } from "../../dtos/verification/request/update-verification.dto";
import { UploadVerificationDocumentResponseDto } from "../../dtos/verification/response/upload-verification-document.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class UpdateVerificationDocumentUseCase implements IUseCase<UpdateVerificationInputDto, UploadVerificationDocumentResponseDto> {
    constructor(
        private readonly _verificationDocumentRepository: IVerificationDocumentRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _imageUploadService: ImageUploadService
    ){}

    async execute(input: UpdateVerificationInputDto): Promise<UploadVerificationDocumentResponseDto> {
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

        let newFileUrls: string[] = [];
        if (input.new_files && input.new_files.length > 0) {
            newFileUrls = await Promise.all(
                input.new_files.map((file) => this._imageUploadService.uploadImage(file.buffer, APPLICATION_CONSTANTS.KYC_VERIFICATION.VERIFICATIONS))
            );
        }

        const keptFileIds = input.kept_file_ids !== undefined
            ? input.kept_file_ids
            : (existingDoc.files?.map((f) => f.id) || []);

        const currentFilesCount = keptFileIds.length;

        if (currentFilesCount + newFileUrls.length === 0) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.KYC_VERIFICATION.AT_LEAST_ONE_VERIFICATION_DOCUMENT_FILE_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        }

        if (existingDoc.files && existingDoc.files.length > 0) {
            const filesToDelete = existingDoc.files.filter((f) => !keptFileIds.includes(f.id));

            if (filesToDelete.length > 0) {
                await Promise.all(
                    filesToDelete.map((f) => this._imageUploadService.deleteImageByUrl(f.file_url).catch(() => {}))
                );
            }
        }

        const updated = await this._verificationDocumentRepository.updateDocument(input.id, {
            document_name: input.document_name,
            kept_file_ids: keptFileIds,
            new_file_urls: newFileUrls
        });

        if (!updated) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.KYC_VERIFICATION.FAILED_TO_UPDATE_VERIFICATION_DOCUMENT, ERROR_KINDS.NOT_FOUND);
        }

        return updated;
    }
}
