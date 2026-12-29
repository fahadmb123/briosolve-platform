import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ICategoryRepository } from "../../../domain/repositories/ICategoryRepository";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { invalidateCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class DeleteCategoryUseCase implements IUseCase<string, boolean> {
    constructor(
        private readonly _categoryRepository: ICategoryRepository,
        private readonly _imageUploadService: ImageUploadService
    ) {}

    async execute(id: string): Promise<boolean> {
        const category = await this._categoryRepository.findById(id);
        if (!category) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }
        if (category.image) {
            await this._imageUploadService.deleteImageByUrl(category.image);
        }

        const deleted = await this._categoryRepository.delete(id);
        if (deleted) {
            await invalidateCatalogCache(APPLICATION_CONSTANTS.SERVICE_CATALOG.CATALOG_CATEGORIES);
        }
        return deleted;
    }
}
