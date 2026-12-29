import { INotificationRepository } from "../../../domain/repositories/INotification.repository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserRepository } from "../../../../auth/public";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";



export class GetUnreadCountUseCase implements IUseCase<string,number>{
    constructor(
        private readonly _notificationRepository: INotificationRepository,
        private readonly _userRepository: IUserRepository,
    ) {}

    async execute(userId:string): Promise<number> {
        const user = await this._userRepository.findById(userId)

        if (!user){
            throw new ApplicationError(
                ERROR_CODES.USER_NOT_FOUND,
                ERROR_MESSAGES.NOTIFICATION.USER_NOT_FOUND,
                ERROR_KINDS.NOT_FOUND
            )
        }

        const unreadCount = await this._notificationRepository.getUnreadCount(userId)

        return unreadCount
    }
}