import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IUserAccountBlockRepository } from "../../../domain/repositories/IUserAccountBlockRepository";
import { IAccountReactivationRequestRepository } from "../../../domain/repositories/IAccountReactivationRequestRepository";
import { AccountReactivationRequest } from "../../../domain/entities/accountReactivationRequest.entity";
import { IEmailSender } from "../../../../../shared/interfaces/services/IEmailSender.service";
import type { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export type RequestReactivationDto = {
    email: string;
    reason: string;
    registrationId?: string;
};

export class CreateAccountReactivationRequestUseCase {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _userAccountBlockRepository: IUserAccountBlockRepository,
        private readonly _reactivationRequestRepository: IAccountReactivationRequestRepository,
        private readonly _emailSender: IEmailSender,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore
    ) {}

    async execute(input: RequestReactivationDto): Promise<AccountReactivationRequest> {
        const email = input.email?.trim().toLowerCase();
        const reason = input.reason?.trim();

        if (!email) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USER_MANAGEMENT.EMAIL_ADDRESS_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        if (!reason || reason.length < 10) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USER_MANAGEMENT.PLEASE_PROVIDE_A_DETAILED_EXPLANATION_MINIMUM_10, ERROR_KINDS.VALIDATION);

        if (!input.registrationId) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.USER_MANAGEMENT.VERIFICATION_SESSION_EXPIRED_PLEASE_VERIFY_YOUR_, ERROR_KINDS.AUTHENTICATION);
        }

        const session = await this._pendingRegistrationStore.get(input.registrationId);
        if (!session || session.for !== APPLICATION_CONSTANTS.USER_MANAGEMENT.REACTIVATE_ACCOUNT || !(session as { isVerified?: boolean }).isVerified) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.USER_MANAGEMENT.PLEASE_VERIFY_YOUR_EMAIL_BEFORE_SUBMITTING_THE_R, ERROR_KINDS.AUTHENTICATION);
        }

        if (session.email.toLowerCase() !== email) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USER_MANAGEMENT.SUBMITTED_EMAIL_DOES_NOT_MATCH_VERIFIED_EMAIL, ERROR_KINDS.VALIDATION);
        }

        const user = await this._userRepository.findByEmail(email);
        if (!user) throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.NO_ACCOUNT_FOUND_WITH_THIS_EMAIL_ADDRESS, ERROR_KINDS.NOT_FOUND);

        if (user.status !== APPLICATION_CONSTANTS.USER_MANAGEMENT.BLOCKED) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USER_MANAGEMENT.THIS_ACCOUNT_IS_CURRENTLY_ACTIVE_AND_NOT_SUSPEND, ERROR_KINDS.CONFLICT);
        }

        const block = await this._userAccountBlockRepository.findByUserId(user.id);
        if (!block) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.NO_ACTIVE_SUSPENSION_RECORD_FOUND_FOR_THIS_ACCOU, ERROR_KINDS.NOT_FOUND);
        }

        const pending = await this._reactivationRequestRepository.findPendingByUserId(user.id);
        if (pending) {
            throw new ApplicationError(ERROR_CODES.CONFLICT, ERROR_MESSAGES.USER_MANAGEMENT.A_REACTIVATION_REQUEST_IS_ALREADY_UNDER_REVIEW_F, ERROR_KINDS.CONFLICT);
        }

        await this._pendingRegistrationStore.delete(input.registrationId);
        await this._emailSender.sendSubmitRequest(user.email);

        return await this._reactivationRequestRepository.create({
            user_id: user.id,
            block_id: block.id,
            reason
        });
    }
}
