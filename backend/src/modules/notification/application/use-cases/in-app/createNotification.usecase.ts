import { INotificationRepository } from "../../../domain/repositories/INotification.repository";
import { CreateNotificationRequestDto } from "../../dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../dtos/response/notification-response.dto";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { NotificationMapper } from "../../mappers/notification.mapper";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { INotificationDelivery } from "../../interfaces/INotificationDelivery";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";


export class CreateNotificationUseCase implements IUseCase<CreateNotificationRequestDto,NotificationResponseDto>{
    constructor(
        private readonly _notificationRepository: INotificationRepository,
        private readonly _notificationDelivery: INotificationDelivery,
    ) {}

    async execute(data: CreateNotificationRequestDto): Promise<NotificationResponseDto> {
        const notification = await this._notificationRepository.create(data)

        if (!notification) {
            throw new ApplicationError(
                ERROR_CODES.CREATION_FAILED,
                ERROR_MESSAGES.NOTIFICATION.CREATION_FAILED,
                ERROR_KINDS.INTERNAL,
            );
        }

        const response = NotificationMapper.toDto(notification)

        await this._notificationDelivery.deliver(response)

        return response
    }
}