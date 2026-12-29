import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { Service } from "../../../domain/entities/service.entity";
import { IServiceRepository } from "../../../domain/repositories/IServiceRepository";
import { ICategoryRepository } from "../../../domain/repositories/ICategoryRepository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { invalidateCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";
import { UpdateServiceUseCaseDto } from "../../dtos/service/request/update-service.dto";
import { ServiceResponseDto } from "../../dtos/service/response/service.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class UpdateServiceUseCase implements IUseCase<UpdateServiceUseCaseDto, ServiceResponseDto> {
    constructor(
        private readonly _serviceRepository: IServiceRepository,
        private readonly _imageUploadService: ImageUploadService,
        private readonly _categoryRepository: ICategoryRepository
    ) {}

    async execute(input: UpdateServiceUseCaseDto): Promise<ServiceResponseDto> {
        const existingService = await this._serviceRepository.findById(input.id);
        if (!existingService) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.SERVICE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (input.input.category_id) {
            const category = await this._categoryRepository.findById(input.input.category_id);
            if (!category) {
                throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
            }
        }

        if (input.input.name) {
            input.input.name = input.input.name.trim().toLowerCase();
            const serviceWithName = await this._serviceRepository.findByName(input.input.name);
            if (serviceWithName && String(serviceWithName.id) !== String(input.id)) {
                throw new ApplicationError(ERROR_CODES.CONFLICT, ERROR_MESSAGES.SERVICE_CATALOG.SERVICE_WITH_THIS_NAME_ALREADY_EXISTS, ERROR_KINDS.CONFLICT);
            }
        }

        if (input.imageBuffer) {
            if (existingService.image) {
                await this._imageUploadService.deleteImageByUrl(existingService.image);
            }
            const imageUrl = await this._imageUploadService.uploadImage(input.imageBuffer, APPLICATION_CONSTANTS.SERVICE_CATALOG.SERVICES);
            input.input.image = imageUrl;
        } else if (input.input.image && input.input.image !== existingService.image && existingService.image) {
            await this._imageUploadService.deleteImageByUrl(existingService.image);
        }

        const service = await this._serviceRepository.update(input);
        if (!service) {
            throw new ApplicationError(ERROR_CODES.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.SERVICE_CATALOG.FAILED_TO_UPDATE_SERVICE, ERROR_KINDS.INTERNAL);
        }
        await invalidateCatalogCache(APPLICATION_CONSTANTS.SERVICE_CATALOG.CATALOG_SERVICES);
        await invalidateCatalogCache(APPLICATION_CONSTANTS.SERVICE_CATALOG.CATALOG_CATEGORIES);
        return service;
    }
}
