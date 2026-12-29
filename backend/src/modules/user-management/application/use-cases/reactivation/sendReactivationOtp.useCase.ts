import { randomUUID } from "crypto";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IUserAccountBlockRepository } from "../../../domain/repositories/IUserAccountBlockRepository";
import { IAccountReactivationRequestRepository } from "../../../domain/repositories/IAccountReactivationRequestRepository";
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service";
import type { IOtpGenerator } from "../../../../../shared/interfaces/services/IOtpGenerator.service";
import type { IEmailSender } from "../../../../../shared/interfaces/services/IEmailSender.service";
import type { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export type SendReactivationOtpDto = {
    email: string;
};

export class SendReactivationOtpUseCase {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _userAccountBlockRepository: IUserAccountBlockRepository,
        private readonly _reactivationRequestRepository: IAccountReactivationRequestRepository,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _otpGenerate: IOtpGenerator,
        private readonly _emailSender: IEmailSender,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore
    ) {}

    async execute(input: SendReactivationOtpDto): Promise<{ registrationId: string; expiresIn: number }> {
        const email = input.email?.trim().toLowerCase();

        if (!email) throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USER_MANAGEMENT.EMAIL_ADDRESS_IS_REQUIRED, ERROR_KINDS.VALIDATION);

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

        const otp = this._otpGenerate.generate();
        const otpHash = await this._passwordHasher.hash(otp);
        const registrationId = randomUUID();
        const otpExpiresIn = 60;
        const otpExpiresAt = Date.now() + otpExpiresIn * 1000;
        const registrationTtl = 10 * 60;

        await this._pendingRegistrationStore.save(registrationId, {
            name: user.name,
            email: user.email,
            otpHash,
            attempts: 0,
            path: APPLICATION_CONSTANTS.USER_MANAGEMENT.ACCOUNT_REQUEST,
            otpExpiresAt,
            for: APPLICATION_CONSTANTS.USER_MANAGEMENT.REACTIVATE_ACCOUNT,
            userId: user.id
        }, registrationTtl);

        await this._emailSender.sendOtp(user.email, otp);

        return { registrationId, expiresIn: otpExpiresIn };
    }
}
