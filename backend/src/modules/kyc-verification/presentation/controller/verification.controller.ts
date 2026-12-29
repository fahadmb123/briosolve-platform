import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { UpdateKycStatusInput } from "../../application/use-cases/review/updateKycStatus.useCase";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { UpdateVerificationInputDto } from "../../application/dtos/verification/request/update-verification.dto";
import { UploadVerificationInputDto } from "../../application/dtos/verification/request/upload-verification.dto";
import { UploadVerificationDocumentResponseDto } from "../../application/dtos/verification/response/upload-verification-document.dto";
import { GetAdminKycRequestsInput } from "../../application/dtos/admin/request/get-admin-kyc.dto";
import { GetAdminKycResponse } from "../../application/dtos/admin/response/get-admin-kyc.dto";
import { ERROR_CODES, ERROR_KINDS, SORT_ORDERS } from "../../../../shared/constants/http";
import { TYPE_NAMES } from "../../../../shared/constants/domain";

export class VerificationController extends BaseController {
    constructor(
        private readonly _uploadVerificationDocumentUseCase: IUseCase<UploadVerificationInputDto, UploadVerificationDocumentResponseDto>,
        private readonly _getProviderVerificationsUseCase: IUseCase<string, UploadVerificationDocumentResponseDto[]>,
        private readonly _updateVerificationDocumentUseCase: IUseCase<UpdateVerificationInputDto, UploadVerificationDocumentResponseDto>,
        private readonly _deleteVerificationDocumentUseCase: IUseCase<{ id: string; userId: string }, boolean>,
        private readonly _getAdminVerificationsUseCase: IUseCase<GetAdminKycRequestsInput, GetAdminKycResponse>,
        private readonly _updateKycStatusUseCase: IUseCase<UpdateKycStatusInput, void>
    ) {
        super();
    }

    uploadVerification = async (req: Request, res: Response) => {
        const user = req.user!;

        const uploadedFiles: Express.Multer.File[] = [];
        if (Array.isArray(req.files)) {
            uploadedFiles.push(...req.files);
        } else if (req.file) {
            uploadedFiles.push(req.file);
        }

        if (uploadedFiles.length === 0) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.KYC_VERIFICATION.AT_LEAST_ONE_VERIFICATION_DOCUMENT_FILE_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        }

        const input: UploadVerificationInputDto = {
            userId: user.userId,
            document_type: req.body.document_type,
            document_name: req.body.document_name,
            files: uploadedFiles.map((file) => ({
                buffer: file.buffer,
                originalname: file.originalname,
                mimetype: file.mimetype
            }))
        };

        const result = await this._uploadVerificationDocumentUseCase.execute(input);
        return this.sendSuccess(res, RESPONSE_MESSAGES.KYC_VERIFICATION.SUBMITTED, result);
    };

    updateVerification = async (req: Request, res: Response) => {
        const user = req.user!;
        const id = req.params.id;
        if (!id) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.KYC_VERIFICATION.DOCUMENT_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        }

        const uploadedFiles: Express.Multer.File[] = [];
        if (Array.isArray(req.files)) {
            uploadedFiles.push(...req.files);
        } else if (req.file) {
            uploadedFiles.push(req.file);
        }

        let keptFileIds: string[] | undefined = undefined;
        if (req.body.kept_file_ids !== undefined) {
            try {
                keptFileIds = typeof req.body.kept_file_ids === TYPE_NAMES.STRING
                    ? JSON.parse(req.body.kept_file_ids)
                    : req.body.kept_file_ids;
            } catch {
                keptFileIds = Array.isArray(req.body.kept_file_ids)
                    ? req.body.kept_file_ids
                    : [req.body.kept_file_ids];
            }
        }

        const input: UpdateVerificationInputDto = {
            id: id as string,
            userId: user.userId,
            document_name: req.body.document_name,
            kept_file_ids: keptFileIds,
            new_files: uploadedFiles.map((file) => ({
                buffer: file.buffer,
                originalname: file.originalname,
                mimetype: file.mimetype
            }))
        };

        const result = await this._updateVerificationDocumentUseCase.execute(input);
        return this.sendSuccess(res, RESPONSE_MESSAGES.KYC_VERIFICATION.UPDATED, result);
    };

    deleteVerification = async (req: Request, res: Response) => {
        const user = req.user!;
        const id = req.params.id;
        if (!id) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.KYC_VERIFICATION.DOCUMENT_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        }

        await this._deleteVerificationDocumentUseCase.execute({
            id: id as string,
            userId: user.userId
        });
        return this.sendSuccess(res, RESPONSE_MESSAGES.KYC_VERIFICATION.DELETED, null);
    };

    getProviderVerifications = async (req: Request, res: Response) => {
        const user = req.user!;
        const documents = await this._getProviderVerificationsUseCase.execute(user.userId);
        return this.sendSuccess(res, RESPONSE_MESSAGES.KYC_VERIFICATION.VERIFICATION_DOCUMENTS_RETRIEVED_SUCCESSFULLY, documents);
    };

    getAdminVerifications = async (req: Request, res: Response) => {
        const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
        const search = req.query.search as string | undefined;
        const status = req.query.status as string | undefined;
        const sort = req.query.sort as typeof SORT_ORDERS.ASC | typeof SORT_ORDERS.DESC | undefined;

        const result = await this._getAdminVerificationsUseCase.execute({
            page,
            limit,
            search,
            status,
            sort
        });
        return this.sendSuccess(res, RESPONSE_MESSAGES.KYC_VERIFICATION.ADMIN_VERIFICATION_REQUESTS_RETRIEVED_SUCCESSFULLY, result);
    };

    updateKycStatus = async (req: Request, res: Response) => {
        const providerId = req.params.id || req.body.providerId;
        const status = req.body.status;
        const rejectionReason = req.body.rejectionReason || req.body.rejection_reason;
        const documentId = req.body.documentId;

        await this._updateKycStatusUseCase.execute({
            providerId,
            status,
            rejectionReason,
            documentId
        });
        return this.sendSuccess(res, RESPONSE_MESSAGES.KYC_VERIFICATION.KYC_STATUS_UPDATED(status), null);
    };
}
