import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IServiceRepository } from "../../../domain/repositories/IServiceRepository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { invalidateCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";

export class DeleteServiceUseCase implements IUseCase<string, boolean> {
    constructor(
        private readonly _serviceRepository: IServiceRepository,
        private readonly _imageUploadService: ImageUploadService
    ){}

    async execute(id: string): Promise<boolean> {
        const existingService = await this._serviceRepository.findById(id);
        if (!existingService) {
            throw new ApplicationError("NOT_FOUND", "Service not found", "NOT_FOUND");
        }
        if (existingService.image) {
            await this._imageUploadService.deleteImageByUrl(existingService.image);
        }
        const deleted = await this._serviceRepository.delete(id);
        if (deleted) {
            await invalidateCatalogCache("catalog:services:");
        }
        return deleted;
    }
}
