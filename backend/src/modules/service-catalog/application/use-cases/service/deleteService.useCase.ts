import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IServiceRepository } from "../../../domain/repositories/IServiceRepository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { invalidateCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class DeleteServiceUseCase implements IUseCase<string, boolean> {
    constructor(
        private readonly _serviceRepository: IServiceRepository,
        private readonly _imageUploadService: ImageUploadService
    ){}

    async execute(id: string): Promise<boolean> {
        const existingService = await this._serviceRepository.findById(id);
        if (!existingService) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.SERVICE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }
        if (existingService.image) {
            await this._imageUploadService.deleteImageByUrl(existingService.image);
        }
        const deleted = await this._serviceRepository.delete(id);
        if (deleted) {
            await invalidateCatalogCache(APPLICATION_CONSTANTS.SERVICE_CATALOG.CATALOG_SERVICES);
        }
        return deleted;
    }
}
