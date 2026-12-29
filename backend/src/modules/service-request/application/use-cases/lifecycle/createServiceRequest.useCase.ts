import { Buffer } from "node:buffer";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IServiceRequestRepository } from "../../../domain/repositories/IServiceRequestRepository";
import { IServiceRequestProviderRepository } from "../../../domain/repositories/IServiceRequestProviderRepository";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { CreateServiceRequestInputDto } from "../../dtos/request/create-service-request.dto";
import { ServiceRequestResponseDto } from "../../dtos/response/service-request.dto";
import { ServiceRequestMapper } from "../../mappers/serviceRequest.mapper";
import { CreateBulkNotificationRequestDto } from "../../../../notification/application/dtos/request/create-bulk-notifications.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { IUserRepository } from "../../../../user-management/domain/repositories/IUserRepository";
import { IAddressRepository } from "../../../../user-management/domain/repositories/IAddressRepository";
import { IProviderSelectionService } from "../../interfaces/services/IProviderSelectionService";
import { NotificationType } from "../../../../notification/domain/entities/notification.entity";
import { logger } from "../../../../../shared/logger/logger";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class CreateServiceRequestUseCase implements IUseCase<CreateServiceRequestInputDto, ServiceRequestResponseDto> {
    constructor(
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _imageUploadService: ImageUploadService,
        private readonly _createBulkNotificationUseCase: IUseCase<CreateBulkNotificationRequestDto, NotificationResponseDto[]>,
        private readonly _userRepository: IUserRepository,
        private readonly _addressRepository: IAddressRepository,
        private readonly _providerSelectionService: IProviderSelectionService,
        private readonly _serviceRequestProviderRepository: IServiceRequestProviderRepository
    ) {}

    async execute(input: CreateServiceRequestInputDto): Promise<ServiceRequestResponseDto> {
        if (!input.customerId) throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.SERVICE_REQUEST.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);

        if (!input.images || input.images.length === 0) throw new ApplicationError(ERROR_CODES.VALIDATION, ERROR_MESSAGES.SERVICE_REQUEST.AT_LEAST_ONE_IMAGE_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        if (input.images.length > 5) throw new ApplicationError(ERROR_CODES.VALIDATION, ERROR_MESSAGES.SERVICE_REQUEST.MAXIMUM_5_IMAGES_ALLOWED, ERROR_KINDS.VALIDATION);

        const imageUrls = await Promise.all(
            input.images.map(async (img) => {
                if (img.startsWith(APPLICATION_CONSTANTS.SERVICE_REQUEST.DATA)) {
                    const base64Data = img.replace(/^data:image\/\w+;base64,/, APPLICATION_CONSTANTS.SERVICE_REQUEST.EMPTY);
                    const buffer = Buffer.from(base64Data, APPLICATION_CONSTANTS.SERVICE_REQUEST.BASE64);
                    if (buffer.length > 10 * 1024 * 1024) {
                        throw new ApplicationError(ERROR_CODES.VALIDATION, ERROR_MESSAGES.SERVICE_REQUEST.EACH_IMAGE_MUST_NOT_EXCEED_10MB, ERROR_KINDS.VALIDATION);
                    }
                    return await this._imageUploadService.uploadImage(buffer, APPLICATION_CONSTANTS.SERVICE_REQUEST.SERVICE_REQUESTS);
                }
                return img;
            })
        );

        const serviceRequest = await this._serviceRequestRepository.create({
            ...input,
            imageUrls
        });

        if (!serviceRequest) throw new ApplicationError(ERROR_CODES.FAILED, ERROR_MESSAGES.SERVICE_REQUEST.FAILED_TO_CREATE_SERVICE_REQUEST, ERROR_KINDS.INTERNAL);

        const customerAddress = await this._addressRepository.findById(input.selectedAddressId);

        if (!customerAddress) throw new ApplicationError(ERROR_CODES.ADDRESS_NOT_FOUND, ERROR_MESSAGES.SERVICE_REQUEST.ADDRESS_NOT_FOUND, ERROR_KINDS.NOT_FOUND);

        const customerLat = Number(customerAddress?.latitude);
        const customerLng = Number(customerAddress?.longitude);

        const providers = await this._userRepository.getActiveProviders();

        const nearestProvidersIds: string[] = await this._providerSelectionService.getNearbyProviderIds({
            providers,
            customerId: input.customerId,
            customerLat,
            customerLng,
            subServiceId: input.subserviceId
        });

        const matchedProviderProfileIds = providers
            .filter((p) => nearestProvidersIds.includes(p.id) && p.provider_profile?.id)
            .map((p) => p.provider_profile!.id);

        if (matchedProviderProfileIds.length > 0) {
            await this._serviceRequestProviderRepository.createMany(
                serviceRequest.id,
                matchedProviderProfileIds
            );
        }

        const notification = {
            recipientIds: nearestProvidersIds,
            title: APPLICATION_CONSTANTS.SERVICE_REQUEST.NEW_SERVICE_REQUEST,
            title_code: APPLICATION_CONSTANTS.SERVICE_REQUEST.NEW_SERVICE_REQUEST_2,
            message: `${input.title} needed by ${input.specificDate || input.urgency}`,
            type: APPLICATION_CONSTANTS.SERVICE_REQUEST.INFO as NotificationType
        };

        try {
            await this._createBulkNotificationUseCase.execute(notification);
        } catch (error) {
            logger.error(
                { err: error, userId: input.customerId },
                APPLICATION_CONSTANTS.SERVICE_REQUEST.FAILED_TO_CREATE_SERVICE_REQUEST_NOTIFICATION
            );
        }

        return ServiceRequestMapper.toDto(serviceRequest);
    }
}
