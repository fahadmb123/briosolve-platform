import { IPushSubscriptionRepository } from "../../../domain/repositories/IPushSubscription.respository";
import { IUserRepository } from "../../../../auth/public";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { SavePushSubscriptionRequestDto } from "../../dtos/request/save-push-subscription.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class SavePushSubscriptionUseCase implements IUseCase<SavePushSubscriptionRequestDto, void> {
    constructor(
        private readonly _pushSubscriptionRepository: IPushSubscriptionRepository,
        private readonly _userRepository: IUserRepository,
    ) {}

    async execute(data: SavePushSubscriptionRequestDto): Promise<void> {
        const user = await this._userRepository.findById(data.userId);

        if (!user) {
            throw new ApplicationError(
                ERROR_CODES.USER_NOT_FOUND,
                ERROR_MESSAGES.NOTIFICATION.USER_NOT_FOUND,
                ERROR_KINDS.NOT_FOUND
            );
        }

        await this._pushSubscriptionRepository.saveSubscription({
            userId: data.userId,
            endpoint: data.endpoint,
            p256dh: data.p256dh,
            auth: data.auth,
        });
    }
}

