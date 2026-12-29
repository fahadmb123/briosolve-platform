import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { Service } from "../../../domain/entities/service.entity";
import { IServiceRepository } from "../../../domain/repositories/IServiceRepository";
import { ICategoryRepository } from "../../../domain/repositories/ICategoryRepository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { AddServiceUseCaseInputDto } from "../../dtos/service/request/add-service.dto";
import { ServiceResponseDto } from "../../dtos/service/response/service.dto";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { invalidateCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class AddServiceUseCase implements IUseCase<AddServiceUseCaseInputDto, ServiceResponseDto> {
    constructor(
        private readonly _serviceRepository: IServiceRepository,
        private readonly _imageUploadService: ImageUploadService,
        private readonly _categoryRepository: ICategoryRepository
    ) {}

    async execute(input: AddServiceUseCaseInputDto): Promise<ServiceResponseDto> {
        if (input.category_id) {
            const category = await this._categoryRepository.findById(input.category_id);
            if (!category) {
                throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.CATEGORY_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
            }
        }

        const normalizedName = input.name.trim().toLowerCase();
        const existingService = await this._serviceRepository.findByName(normalizedName);
        if (existingService) {
            throw new ApplicationError(ERROR_CODES.CONFLICT, ERROR_MESSAGES.SERVICE_CATALOG.SERVICE_WITH_THIS_NAME_ALREADY_EXISTS, ERROR_KINDS.CONFLICT);
        }

        input.name = normalizedName;

        if (input.imageBuffer) {
            input.image = await this._imageUploadService.uploadImage(input.imageBuffer, APPLICATION_CONSTANTS.SERVICE_CATALOG.SERVICES);
        }

        const service = await this._serviceRepository.add(input);
        if (!service) {
            throw new ApplicationError(ERROR_CODES.INTERNAL_SERVER_ERROR, ERROR_MESSAGES.SERVICE_CATALOG.FAILED_TO_ADD_SERVICE, ERROR_KINDS.INTERNAL);
        }
        await invalidateCatalogCache(APPLICATION_CONSTANTS.SERVICE_CATALOG.CATALOG_SERVICES);
        return service;
    }
}
