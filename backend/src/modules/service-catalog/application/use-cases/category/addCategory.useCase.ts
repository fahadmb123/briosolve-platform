import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { Category } from "../../../domain/entities/category.entity";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ICategoryRepository } from "../../../domain/repositories/ICategoryRepository";
import { AddCategoryUseCaseInputDto } from "../../dtos/category/request/add-category.dto";
import { CategoryResponseDto } from "../../dtos/category/response/category.dto";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { invalidateCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class AddCategoryUseCase implements IUseCase<AddCategoryUseCaseInputDto, CategoryResponseDto> {
    constructor(
        private readonly _categoryRepository: ICategoryRepository,
        private readonly _imageUploadService: ImageUploadService
    ) {}

    async execute(input: AddCategoryUseCaseInputDto): Promise<CategoryResponseDto> {
        const normalizedName = input.name.trim().toLowerCase();
        const isName = await this._categoryRepository.findByName(normalizedName);

        if (isName) {
            throw new ApplicationError(ERROR_CODES.NAME_ALREADY_EXIST, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_WITH_THIS_NAME_ALREADY_EXISTS, ERROR_KINDS.CONFLICT);
        }

        input.name = normalizedName;

        if (input.imageBuffer) {
            input.image = await this._imageUploadService.uploadImage(input.imageBuffer, APPLICATION_CONSTANTS.SERVICE_CATALOG.CATEGORIES);
        }

        const category = await this._categoryRepository.add(input);

        if (!category) {
            throw new ApplicationError(ERROR_CODES.FAILED, ERROR_MESSAGES.SERVICE_CATALOG.FAILED_TO_ADD_CATEGORY, ERROR_KINDS.INTERNAL);
        }

        await invalidateCatalogCache(APPLICATION_CONSTANTS.SERVICE_CATALOG.CATALOG_CATEGORIES);
        return category;
    }
}
