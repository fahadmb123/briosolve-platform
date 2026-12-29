import { Buffer } from "node:buffer";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IServiceRequestRepository } from "../../../domain/repositories/IServiceRequestRepository";
import { IServiceRequestProviderRepository } from "../../../domain/repositories/IServiceRequestProviderRepository";
import { ImageUploadService } from "../../../../../shared/interfaces/services/IImageUpload.service";
import { UpdateServiceRequestDto } from "../../dtos/request/update-service-request.dto";
import { ServiceRequestDetailsDto } from "../../dtos/response/service-request.dto";
import { StorageUtil } from "../../../../../shared/utils/storage.util";
import { CreateBulkNotificationRequestDto } from "../../../../notification/application/dtos/request/create-bulk-notifications.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { NotificationType } from "../../../../notification/domain/entities/notification.entity";
import { IUserRepository } from "../../../../user-management/domain/repositories/IUserRepository";
import { IAddressRepository } from "../../../../user-management/domain/repositories/IAddressRepository";
import { IProviderSelectionService } from "../../interfaces/services/IProviderSelectionService";
import { logger } from "../../../../../shared/logger/logger";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class UpdateServiceRequestUseCase implements IUseCase<UpdateServiceRequestDto, ServiceRequestDetailsDto> {
    constructor(
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _imageUploadService: ImageUploadService,
        private readonly _createBulkNotificationUseCase: IUseCase<CreateBulkNotificationRequestDto, NotificationResponseDto[]>,
        private readonly _serviceRequestProviderRepository: IServiceRequestProviderRepository,
        private readonly _userRepository: IUserRepository,
        private readonly _addressRepository: IAddressRepository,
        private readonly _providerSelectionService: IProviderSelectionService
    ) {}

    async execute(dto: UpdateServiceRequestDto): Promise<ServiceRequestDetailsDto> {
        const existing = await this._serviceRequestRepository.findDetailsById(dto.id, dto.customerId);
        if (!existing) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_REQUEST.SERVICE_REQUEST_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (existing.status !== APPLICATION_CONSTANTS.SERVICE_REQUEST.PENDING && existing.status !== APPLICATION_CONSTANTS.SERVICE_REQUEST.ACTIVE) {
            throw new ApplicationError(
                ERROR_CODES.EDIT_NOT_ALLOWED,
                `Requests cannot be edited in their current status (${existing.status})`,
                ERROR_KINDS.VALIDATION
            );
        }

        const quotationsReceived = (existing.quotations_count ?? 0) > 0;

        if (quotationsReceived) {
            if (dto.categoryId && dto.categoryId !== existing.category_id) {
                throw new ApplicationError(
                    ERROR_CODES.RESTRICTED_FIELD_UPDATE,
                    ERROR_MESSAGES.SERVICE_REQUEST.SERVICE_CATEGORY_CANNOT_BE_MODIFIED_ONCE_QUOTATI,
                    ERROR_KINDS.VALIDATION
                );
            }

            if (dto.subserviceId !== undefined && dto.subserviceId !== existing.subservice_id) {
                throw new ApplicationError(
                    ERROR_CODES.RESTRICTED_FIELD_UPDATE,
                    ERROR_MESSAGES.SERVICE_REQUEST.SUBSERVICE_CANNOT_BE_MODIFIED_ONCE_QUOTATIONS_HA,
                    ERROR_KINDS.VALIDATION
                );
            }

            if (dto.selectedAddressId && dto.selectedAddressId !== existing.address_id) {
                throw new ApplicationError(
                    ERROR_CODES.RESTRICTED_FIELD_UPDATE,
                    ERROR_MESSAGES.SERVICE_REQUEST.SERVICE_LOCATION_CANNOT_BE_MODIFIED_ONCE_QUOTATI,
                    ERROR_KINDS.VALIDATION
                );
            }
        }

        if (dto.imageUrls !== undefined && existing.images && existing.images.length > 0) {
            const retainedKeys = new Set(
                (dto.imageUrls ?? [])
                    .filter((url) => !url.startsWith(APPLICATION_CONSTANTS.SERVICE_REQUEST.DATA))
                    .map((url) => StorageUtil.extractKey(url) ?? url)
            );
            const removedImages = existing.images.filter((img) => {
                const key = StorageUtil.extractKey(img.image_key) ?? img.image_key;
                return !retainedKeys.has(key);
            });
            for (const img of removedImages) {
                await this._imageUploadService.deleteImageByUrl(img.image_key);
            }
        }

        let processedImageUrls = dto.imageUrls;
        if (dto.imageUrls && dto.imageUrls.length > 0) {
            if (dto.imageUrls.length > 5) {
                throw new ApplicationError(ERROR_CODES.VALIDATION, ERROR_MESSAGES.SERVICE_REQUEST.MAXIMUM_5_IMAGES_ALLOWED, ERROR_KINDS.VALIDATION);
            }
            processedImageUrls = await Promise.all(
                dto.imageUrls.map(async (img) => {
                    if (img.startsWith(APPLICATION_CONSTANTS.SERVICE_REQUEST.DATA)) {
                        const base64Data = img.replace(/^data:image\/\w+;base64,/, APPLICATION_CONSTANTS.SERVICE_REQUEST.EMPTY);
                        const buffer = Buffer.from(base64Data, APPLICATION_CONSTANTS.SERVICE_REQUEST.BASE64);
                        if (buffer.length > 10 * 1024 * 1024) {
                            throw new ApplicationError(ERROR_CODES.VALIDATION, ERROR_MESSAGES.SERVICE_REQUEST.EACH_IMAGE_MUST_NOT_EXCEED_10MB, ERROR_KINDS.VALIDATION);
                        }
                        return await this._imageUploadService.uploadImage(buffer, APPLICATION_CONSTANTS.SERVICE_REQUEST.SERVICE_REQUESTS);
                    }
                    return StorageUtil.extractKey(img) ?? img;
                })
            );
        }

        await this._serviceRequestRepository.update(dto.id, dto.customerId, {
            ...dto,
            imageUrls: processedImageUrls
        });

        const updated = await this._serviceRequestRepository.findDetailsById(dto.id, dto.customerId);
        if (!updated) {
            throw new ApplicationError(ERROR_CODES.UPDATE_FAILED, ERROR_MESSAGES.SERVICE_REQUEST.FAILED_TO_RETRIEVE_UPDATED_SERVICE_REQUEST, ERROR_KINDS.INTERNAL);
        }

        const providers = await this._userRepository.getActiveProviders();
        const profileToUserIdMap = new Map<string, string>();
        for (const p of providers) {
            if (p.provider_profile?.id) {
                profileToUserIdMap.set(p.provider_profile.id, p.id);
            }
        }

        let newMatchedProviderIds: string[] = [];
        if (dto.selectedAddressId || dto.subserviceId) {
            try {
                const effectiveAddressId = dto.selectedAddressId || updated.address_id;
                const effectiveSubserviceId = dto.subserviceId || updated.subservice_id;
                const customerAddress = await this._addressRepository.findById(effectiveAddressId);

                if (customerAddress && effectiveSubserviceId) {
                    const customerLat = Number(customerAddress.latitude);
                    const customerLng = Number(customerAddress.longitude);

                    newMatchedProviderIds = await this._providerSelectionService.getNearbyProviderIds({
                        providers,
                        customerId: dto.customerId,
                        customerLat,
                        customerLng,
                        subServiceId: effectiveSubserviceId
                    });

                    const matchedProviderProfileIds = providers
                        .filter((p) => newMatchedProviderIds.includes(p.id) && p.provider_profile?.id)
                        .map((p) => p.provider_profile!.id);

                    if (matchedProviderProfileIds.length > 0) {
                        await this._serviceRequestProviderRepository.createMany(
                            updated.id,
                            matchedProviderProfileIds
                        );
                    }
                }
            } catch (error) {
                logger.error(
                    { err: error, requestId: updated.id },
                    APPLICATION_CONSTANTS.SERVICE_REQUEST.FAILED_TO_REMAP_NEARBY_PROVIDERS_ON_UPDATE
                );
            }
        }

        try {
            const matchedProviders = await this._serviceRequestProviderRepository.findByServiceRequestId(updated.id);
            const existingProviderUserIds = matchedProviders
                .map((p) => p.provider?.user_id || profileToUserIdMap.get(p.provider_id))
                .filter((uid): uid is string => Boolean(uid));

            const allProviderRecipientIds = Array.from(
                new Set([...newMatchedProviderIds, ...existingProviderUserIds])
            );

            if (allProviderRecipientIds.length > 0) {
                const bulkNotification: CreateBulkNotificationRequestDto = {
                    recipientIds: allProviderRecipientIds,
                    title: APPLICATION_CONSTANTS.SERVICE_REQUEST.SERVICE_REQUEST_UPDATED,
                    title_code: APPLICATION_CONSTANTS.SERVICE_REQUEST.SERVICE_REQUEST_UPDATED_2,
                    message: `${updated.title} was updated by the customer.`,
                    type: APPLICATION_CONSTANTS.SERVICE_REQUEST.INFO as NotificationType
                };
                await this._createBulkNotificationUseCase.execute(bulkNotification);
            }
        } catch (error) {
            logger.error(
                { err: error, requestId: updated.id },
                APPLICATION_CONSTANTS.SERVICE_REQUEST.FAILED_TO_NOTIFY_MATCHED_PROVIDERS_ABOUT_UPDATED
            );
        }

        return updated;
    }
}
