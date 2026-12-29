import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { Category } from "../../../domain/entities/category.entity";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ICategoryRepository } from "../../../domain/repositories/ICategoryRepository";
import { UpdateCategoryUseCaseDto } from "../../dtos/category/request/update-category.dto";
import { CategoryResponseDto } from "../../dtos/category/response/category.dto";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { invalidateCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class UpdateCategoryUseCase implements IUseCase<UpdateCategoryUseCaseDto, CategoryResponseDto> {
    constructor(
        private readonly _categoryRepository: ICategoryRepository,
        private readonly _imageUploadService: ImageUploadService,
    ) {}

    async execute(data: UpdateCategoryUseCaseDto): Promise<CategoryResponseDto> {
        const existingCategory = await this._categoryRepository.findById(data.id);
        if (!existingCategory) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (data.input.name) {
            data.input.name = data.input.name.trim().toLowerCase();
            const isExist = await this._categoryRepository.findByName(data.input.name);
            if (isExist && String(isExist.id) !== String(data.id)) {
                throw new ApplicationError(ERROR_CODES.NAME_ALREADY_EXIST, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_WITH_THIS_NAME_ALREADY_EXISTS, ERROR_KINDS.CONFLICT);
            }
        }

        if (data.imageBuffer) {
            if (existingCategory.image) {
                await this._imageUploadService.deleteImageByUrl(existingCategory.image);
            }
            const imageUrl = await this._imageUploadService.uploadImage(data.imageBuffer, APPLICATION_CONSTANTS.SERVICE_CATALOG.CATEGORIES);
            data.input.image = imageUrl;
        } else if (data.input.image && data.input.image !== existingCategory.image && existingCategory.image) {
            await this._imageUploadService.deleteImageByUrl(existingCategory.image);
        }

        const category = await this._categoryRepository.update(data);
        if (!category) {
            throw new ApplicationError(ERROR_CODES.FAILED, ERROR_MESSAGES.SERVICE_CATALOG.FAILED_TO_UPDATE_CATEGORY, ERROR_KINDS.INTERNAL);
        }

        await invalidateCatalogCache(APPLICATION_CONSTANTS.SERVICE_CATALOG.CATALOG_CATEGORIES);
        return category;
    }
}
