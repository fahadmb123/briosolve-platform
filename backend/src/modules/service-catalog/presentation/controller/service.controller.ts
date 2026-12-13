import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ImageUploadService } from "../../../../shared/interfaces/services/IImageUpload.service";
import { AddServiceUseCaseInputDto } from "../../application/dtos/service/request/add-service.dto";
import { UpdateServiceUseCaseDto } from "../../application/dtos/service/request/update-service.dto";
import { GetServicesDto } from "../../application/dtos/category/response/get-service.dto";
import { ServiceResponseDto } from "../../application/dtos/service/response/service.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { TYPE_NAMES } from "../../../../shared/constants/domain";

export class ServiceController extends BaseController {
    constructor(
        private readonly _addServiceUseCase: IUseCase<AddServiceUseCaseInputDto, ServiceResponseDto>,
        private readonly _imageUploadService: ImageUploadService,
        private readonly _updateServiceUseCase: IUseCase<UpdateServiceUseCaseDto, ServiceResponseDto>,
        private readonly _getServicesUseCase: IUseCase<GetServicesDto, { services: ServiceResponseDto[], total: number }>,
        private readonly _deleteServiceUseCase: IUseCase<string, boolean>
    ) { super(); }
    
    addService = async (req: Request, res: Response) => {
        if (!req.file) throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.SERVICE_IMAGE_IS_REQUIRED, ERROR_KINDS.NOT_FOUND);

        let questions = req.body.questions;
        if (typeof questions === TYPE_NAMES.STRING) {
            try {
                questions = JSON.parse(questions);
            } catch {
                questions = null;
            }
        }

        const response = await this._addServiceUseCase.execute({
            ...req.body,
            questions,
            imageBuffer: req.file.buffer
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_CATALOG.ADDED, response);
    }

    updateService = async (req: Request, res: Response) => {
        const id = req.params.id;
        if (!id) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.SERVICE_CATALOG.SERVICE_ID_IS_REQUIRED, ERROR_KINDS.UNSUPPORTED);

        let questions = req.body.questions;
        if (typeof questions === TYPE_NAMES.STRING) {
            try {
                questions = JSON.parse(questions);
            } catch {
                questions = null;
            }
        }

        const response = await this._updateServiceUseCase.execute({
            id: id as string,
            input: {
                ...req.body,
                ...(questions !== undefined && { questions })
            },
            imageBuffer: req.file ? req.file.buffer : undefined
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_CATALOG.UPDATED, response);
    }

    getServices = async (req: Request, res: Response) => {
        const limit = Number(req.query.limit) || 10;
        const response = await this._getServicesUseCase.execute({
            page: Number(req.query.page) || 1,
            limit,
            filter: req.query.filter as string | undefined,
            search: req.query.search as string | undefined
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_CATALOG.SUCCESS, {
            services: response.services,
            total: response.total,
            totalPages: Math.ceil(response.total / limit)
        });
    }

    deleteService = async (req: Request, res: Response) => {
        const id = req.params.id;
        if (!id) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.SERVICE_CATALOG.SERVICE_ID_IS_REQUIRED, ERROR_KINDS.UNSUPPORTED);

        const response = await this._deleteServiceUseCase.execute(id as string);
        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_CATALOG.SERVICE_DELETED_SUCCESSFULLY, response);
    }
}
