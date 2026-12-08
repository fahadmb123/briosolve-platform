import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { Request, Response } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { IPendingCustomerRegistration, IPendingRegistrationStore } from "../../../../shared/interfaces/IPendingRegistration-store";
import { ResendOtpOutput } from "../../application/use-cases/verification/resendOtp.useCase";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { registrationCookie } from "../../../../shared/utils/cookieConfig";
import { OtpVarificationInput } from "../../application/dtos/request/otp-verification.dto";
import { UserResponseDto } from "../../application/dtos/response/user.dto";
import { COOKIE_NAMES, STRING_LITERALS } from "../../../../shared/constants/http";
import { OTP_PURPOSES } from "../../../../shared/constants/domain";

class OtpVarificationController extends BaseController {
    constructor(
        private readonly _otpVarificationUseCase: IUseCase<OtpVarificationInput, { response: UserResponseDto | IPendingCustomerRegistration, for: string, email: string, path?: string }>,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _resendOtpUseCase: IUseCase<string, ResendOtpOutput>
    ) {
        super();
    }

    validate = async (req: Request, res: Response) => {
        const registrationId = req.cookies.registration_id;
        const otp = req.body.otp;
        
        const response = await this._otpVarificationUseCase.execute({ registrationId, otp });

        response.for === OTP_PURPOSES.FORGOT_PASSWORD ? res.cookie(COOKIE_NAMES.RESET_PASSWORD, registrationId, registrationCookie) : null;

        let message: string = RESPONSE_MESSAGES.AUTH.OTP_VERIFICATION_SUCCESS;
        if (response.for === OTP_PURPOSES.CREATE_PROVIDER || response.for === OTP_PURPOSES.REACTIVATE_ACCOUNT || response.for === OTP_PURPOSES.BECOME_PROVIDER || response.for === OTP_PURPOSES.BECOME_CUSTOMER) {
            message = RESPONSE_MESSAGES.AUTH.EMAIL_VERIFIED_SUCCESSFULLY;
        } else if (response.for.includes(OTP_PURPOSES.UPDATE)) {
            message = RESPONSE_MESSAGES.AUTH.UPDATED;
        } else if (response.for === OTP_PURPOSES.CREATE_CUSTOMER) {
            message = RESPONSE_MESSAGES.AUTH.ACCOUNT_CREATED;
        }

        const base = response.response || {};
        const dataToReturn = { ...base, email: response.email, phone: (response as { phone?: string }).phone, path: response.path, for: response.for };

        return this.sendSuccess(res, message, dataToReturn);
    };

    resend = async (req: Request, res: Response) => {
        const registrationId = req.cookies.registration_id;

        const response = await this._resendOtpUseCase.execute(registrationId);

        return this.sendSuccess(res, RESPONSE_MESSAGES.AUTH.OTP_RESENT_SUCCESSFULLY, { expiresIn: response.expiresIn });
    };

    getStatus = async (req: Request, res: Response) => {
        const registrationId = req.cookies.registration_id;

        if (!registrationId) return this.sendSuccess(res, RESPONSE_MESSAGES.AUTH.SUCCESS, { attempts: 0, expiresIn: 0 });

        const response = await this._pendingRegistrationStore.get(registrationId);

        let expiresIn = 0;

        if (response && response.otpExpiresAt) expiresIn = Math.max(0, Math.floor((response.otpExpiresAt - Date.now()) / 1000));

        return this.sendSuccess(res, RESPONSE_MESSAGES.AUTH.SUCCESS, { attempts: response?.attempts || 0, expiresIn, email: response?.email || STRING_LITERALS.EMPTY, phone: response?.phone || STRING_LITERALS.EMPTY, for: response?.for || STRING_LITERALS.EMPTY });
    };
}

export default OtpVarificationController;
