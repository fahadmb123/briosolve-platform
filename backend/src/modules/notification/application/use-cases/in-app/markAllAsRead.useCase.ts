import { INotificationRepository } from "../../../domain/repositories/INotification.repository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserRepository } from "../../../../auth/public";
import { NotificationMapper } from "../../mappers/notification.mapper";
import { NotificationResponseDto } from "../../dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";


export class MarkAllAsReadUseCase implements IUseCase<string,NotificationResponseDto[]>{
    constructor(
        private readonly _notificationRepository: INotificationRepository,
        private readonly _userRepository: IUserRepository,
    ) {}

    async execute(userId:string): Promise<NotificationResponseDto[]> {
        const user = await this._userRepository.findById(userId)

        if (!user){
            throw new ApplicationError(
                ERROR_CODES.USER_NOT_FOUND,
                ERROR_MESSAGES.NOTIFICATION.USER_NOT_FOUND,
                ERROR_KINDS.NOT_FOUND
            )
        }

        const notifications = await this._notificationRepository.markAllAsRead(userId)

        if (!notifications) {
            throw new ApplicationError(
                ERROR_CODES.FAILED_TO_UPDATE_ALL,
                ERROR_MESSAGES.NOTIFICATION.FAILED_TO_UPDATE_ALL,
                ERROR_KINDS.INTERNAL
            )
        }

        return notifications.map((notificastion)=>{
            return NotificationMapper.toDto(notificastion)
        })
    }
}