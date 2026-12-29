import { randomUUID } from "crypto";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service";
import type { IOtpGenerator } from "../../../../../shared/interfaces/services/IOtpGenerator.service";
import type { IEmailSender } from "../../../../../shared/interfaces/services/IEmailSender.service";
import type { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class SendBecomeProviderOtpUseCase implements IUseCase<string,{ registrationId: string; expiresIn: number }>{
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _otpGenerate: IOtpGenerator,
        private readonly _emailSender: IEmailSender,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore
    ) {}

    async execute(userId: string): Promise<{ registrationId: string; expiresIn: number }> {
        const user = await this._userRepository.findById(userId);
        if (!user) throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.USER_NOT_FOUND, ERROR_KINDS.NOT_FOUND);

        if (user.role !== USER_ROLES.CUSTOMER) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USER_MANAGEMENT.ONLY_CUSTOMERS_CAN_BECOME_PROVIDERS, ERROR_KINDS.CONFLICT);
        }

        const otp = this._otpGenerate.generate();
        const otpHash = await this._passwordHasher.hash(otp);
        const registrationId = randomUUID();
        const otpExpiresIn = 60;
        const otpExpiresAt = Date.now() + otpExpiresIn * 1000;
        const registrationTtl = 10 * 60;
        console.log(APPLICATION_CONSTANTS.USER_MANAGEMENT.OTP,otp)
        await this._pendingRegistrationStore.save(registrationId, {
            name: user.name,
            email: user.email,
            otpHash,
            attempts: 0,
            path: APPLICATION_CONSTANTS.USER_MANAGEMENT.PROVIDER_SETTINGS,
            otpExpiresAt,
            for: APPLICATION_CONSTANTS.USER_MANAGEMENT.BECOME_PROVIDER,
            userId: user.id
        }, registrationTtl);

        await this._emailSender.sendOtp(user.email, otp);

        return { registrationId, expiresIn: otpExpiresIn };
    }
}
