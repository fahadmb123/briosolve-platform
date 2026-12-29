import { IUpdateUserStatusUseCase } from "../../interfaces/use-cases/users/update-user.interface";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IUserAccountBlockRepository } from "../../../domain/repositories/IUserAccountBlockRepository";
import { IEmailSender } from "../../../../../shared/interfaces/services/IEmailSender.service";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IAccountReactivationRequestRepository } from "../../../domain/repositories/IAccountReactivationRequestRepository";
import { UpdateUserStatusDto } from "../../dtos/request/user/update-user-status.dto";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { logger } from "../../../../../shared/logger/logger";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export default class UpdateUserStatusUseCase implements IUpdateUserStatusUseCase {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _userAccountBlockRepository: IUserAccountBlockRepository,
        private readonly _emailSender: IEmailSender,
        private readonly _acountReactivationRequestRepository: IAccountReactivationRequestRepository,
        private readonly _createNotificationUseCase: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: UpdateUserStatusDto): Promise<void> {
        const user = await this._userRepository.findById(input.id);

        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.USER_NOT_FOUND_2, ERROR_KINDS.AUTHORIZATION);

        const existReactivationRequest = await this._acountReactivationRequestRepository.findPendingByUserId(input.id);

        if (existReactivationRequest) await this._acountReactivationRequestRepository.deleteByUserId(input.id);

        if (input.status === APPLICATION_CONSTANTS.USER_MANAGEMENT.BLOCKED) {
            const existingBlock = await this._userAccountBlockRepository.findByUserId(input.id);

            if (existingBlock) await this._userAccountBlockRepository.deleteByUserId(input.id);

            const reason = input.reason || APPLICATION_CONSTANTS.USER_MANAGEMENT.ADMINISTRATIVE_BLOCK;

            await this._userAccountBlockRepository.create({
                user_id: input.id,
                blocked_by: input.adminId || input.id,
                reason
            });

            if (existReactivationRequest) {
                await this._emailSender.sendRequestDeniedEmail(user.email, reason);
            } else {
                await this._emailSender.sendBlockEmail(user.email, reason);
            }
        } else if (input.status === APPLICATION_CONSTANTS.USER_MANAGEMENT.ACTIVE) {
            const existingBlock = await this._userAccountBlockRepository.findByUserId(input.id);

            if (existingBlock) await this._userAccountBlockRepository.deleteByUserId(input.id);

            await this._emailSender.sendActivationEmail(user.email);
        }

        await this._userRepository.updateStatus(input.id, input.status);

        if (input.status === APPLICATION_CONSTANTS.USER_MANAGEMENT.BLOCKED || input.status === APPLICATION_CONSTANTS.USER_MANAGEMENT.ACTIVE) {
            const isBlocked = input.status === APPLICATION_CONSTANTS.USER_MANAGEMENT.BLOCKED;

            const notification = {
                recipientId: input.id,
                type: isBlocked ? APPLICATION_CONSTANTS.USER_MANAGEMENT.ERROR : APPLICATION_CONSTANTS.USER_MANAGEMENT.SUCCESS,
                title_code:isBlocked ? APPLICATION_CONSTANTS.USER_MANAGEMENT.ACCOUNT_SUSPENDED : APPLICATION_CONSTANTS.USER_MANAGEMENT.ACCOUNT_ACTIVATED,
                title: isBlocked ? APPLICATION_CONSTANTS.USER_MANAGEMENT.ACCOUNT_SUSPENDED_2 : APPLICATION_CONSTANTS.USER_MANAGEMENT.ACCOUNT_ACTIVATED_2,
                message: isBlocked
                    ? input.reason || APPLICATION_CONSTANTS.USER_MANAGEMENT.YOUR_ACCOUNT_HAS_BEEN_SUSPENDED
                    : APPLICATION_CONSTANTS.USER_MANAGEMENT.YOUR_ACCOUNT_HAS_BEEN_ACTIVATED,
            } as const;

            try {
                await this._createNotificationUseCase.execute(notification);
            } catch (error) {
                logger.error(
                    { err: error, userId: input.id },
                    APPLICATION_CONSTANTS.USER_MANAGEMENT.FAILED_TO_CREATE_ACCOUNT_STATUS_NOTIFICATION,
                );
            }
        }
    }
}
