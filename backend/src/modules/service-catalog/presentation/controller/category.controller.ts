import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ImageUploadService } from "../../../../shared/interfaces/services/IImageUpload.service";
import { AddCategoryUseCaseInputDto } from "../../application/dtos/category/request/add-category.dto";
import { GetCategoriesDto } from "../../application/dtos/category/response/get-categories.dto";
import { UpdateCategoryUseCaseDto } from "../../application/dtos/category/request/update-category.dto";
import { CategoryResponseDto } from "../../application/dtos/category/response/category.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";

export class CategoryController extends BaseController {
    constructor(
        private readonly _addCategoryUseCase: IUseCase<AddCategoryUseCaseInputDto, CategoryResponseDto>,
        private readonly _imageUploadService: ImageUploadService,
        private readonly _updateCategoryUseCase: IUseCase<UpdateCategoryUseCaseDto, CategoryResponseDto>,
        private readonly _getCategoriesUseCase: IUseCase<GetCategoriesDto, { categories: CategoryResponseDto[], total: number, totalPages: number }>,
        private readonly _deleteCategoryUseCase: IUseCase<string, boolean>
    ) { super(); }
    
    addCategory = async (req: Request, res: Response) => {
        if (!req.file) throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_IMAGE_IS_REQUIRED, ERROR_KINDS.NOT_FOUND);

        const response = await this._addCategoryUseCase.execute({
            ...req.body,
            imageBuffer: req.file.buffer
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_CATALOG.ADDED, response);
    }

    updateCategory = async (req: Request, res: Response) => {
        const id = req.params.id;
        if (!id) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_ID_IS_REQUIRED, ERROR_KINDS.UNSUPPORTED);

        const response = await this._updateCategoryUseCase.execute({
            id: id as string,
            input: {
                ...req.body
            },
            imageBuffer: req.file ? req.file.buffer : undefined
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_CATALOG.UPDATED, response);
    }

    getCategories = async (req: Request, res: Response) => {
        const response = await this._getCategoriesUseCase.execute({
            page: Number(req.query.page) || 1,
            limit: Number(req.query.limit) || 10,
            filter: req.query.filter as string | undefined,
            search: req.query.search as string | undefined
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_CATALOG.SUCCESS, {
            categories: response.categories,
            total: response.total,
            totalPages: response.totalPages
        });
    }

    deleteCategory = async (req: Request, res: Response) => {
        const id = req.params.id;
        if (!id) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_ID_IS_REQUIRED, ERROR_KINDS.UNSUPPORTED);

        const response = await this._deleteCategoryUseCase.execute(id as string);
        return this.sendSuccess(res, RESPONSE_MESSAGES.SERVICE_CATALOG.CATEGORY_DELETED_SUCCESSFULLY, response);
    }
}
