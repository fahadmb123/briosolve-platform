import { INotificationRepository } from "../../../domain/repositories/INotification.repository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserRepository } from "../../../../auth/public";
import { UpdateNotificationRequestDto } from "../../dtos/request/update-notificsation.dto";
import { NotificationMapper } from "../../mappers/notification.mapper";
import { NotificationResponseDto } from "../../dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";


export class UpdateNotificationUseCase implements IUseCase<UpdateNotificationRequestDto,NotificationResponseDto>{
    constructor(
        private readonly _notificationRepository: INotificationRepository,
        private readonly _userRepository: IUserRepository,
    ) {}

    async execute(data:UpdateNotificationRequestDto): Promise<NotificationResponseDto> {
        const user = await this._userRepository.findById(data.recipientId)

        if (!user){
            throw new ApplicationError(
                ERROR_CODES.USER_NOT_FOUND,
                ERROR_MESSAGES.NOTIFICATION.USER_NOT_FOUND,
                ERROR_KINDS.NOT_FOUND
            )
        }

        const notification = await this._notificationRepository.findById(data.id)

        if (!notification) {
            throw new ApplicationError(
                ERROR_CODES.NOT_FOUND,
                ERROR_MESSAGES.NOTIFICATION.NOT_FOUND,
                ERROR_KINDS.NOT_FOUND
            )
        }

        const resposne = await this._notificationRepository.update(
            data.id,
            data.input
        )

        if (!resposne) {
            throw new ApplicationError(
                ERROR_CODES.FAILED_TO_UPDATE,
                ERROR_MESSAGES.NOTIFICATION.FAILED_TO_UPDATE,
                ERROR_KINDS.INTERNAL
            )
        }

        return NotificationMapper.toDto(resposne)
    }
}