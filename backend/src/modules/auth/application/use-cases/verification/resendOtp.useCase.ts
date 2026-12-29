import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service";
import type { IOtpGenerator } from "../../../../../shared/interfaces/services/IOtpGenerator.service";
import type { IEmailSender } from "../../../../../shared/interfaces/services/IEmailSender.service";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export type ResendOtpOutput = {
    expiresIn: number;
}

export default class ResendOtpUseCase implements IUseCase<string, ResendOtpOutput> {
    constructor(
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _otpGenerate: IOtpGenerator,
        private readonly _emailSender: IEmailSender
    ) {}

    async execute(registrationId: string): Promise<ResendOtpOutput> {
        if (!registrationId) {
            throw new ApplicationError(ERROR_CODES.REGISTRATION_EXPIRED, ERROR_MESSAGES.AUTH.REGISTRATION_SESSION_EXPIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const data = await this._pendingRegistrationStore.get(registrationId);
        
        if (!data) {
            throw new ApplicationError(ERROR_CODES.REGISTRATION_EXPIRED, ERROR_MESSAGES.AUTH.REGISTRATION_SESSION_EXPIRED, ERROR_KINDS.AUTHENTICATION);
        }

        if (data.attempts >= 5) {
            throw new ApplicationError(ERROR_CODES.MAX_ATTEMPTS, ERROR_MESSAGES.AUTH.MAXIMUM_ATTEMPTS_REACHED, ERROR_KINDS.AUTHENTICATION);
        }

        const otp = this._otpGenerate.generate();
        const otpHash = await this._passwordHasher.hash(otp);
        const otpExpiresIn = 60;
        const otpExpiresAt = Date.now() + otpExpiresIn * 1000;

        data.otpHash = otpHash;
        data.attempts += 1;
        data.otpExpiresAt = otpExpiresAt;

        await this._pendingRegistrationStore.update(registrationId, data);
        await this._emailSender.sendOtp(data.email, otp);

        return { expiresIn: otpExpiresIn };
    }
}
