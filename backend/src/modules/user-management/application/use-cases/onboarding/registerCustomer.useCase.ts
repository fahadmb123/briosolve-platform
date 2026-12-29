import { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { randomUUID } from "crypto";
import type { IOtpGenerator } from "../../../../../shared/interfaces/services/IOtpGenerator.service";
import type { IEmailSender } from "../../../../../shared/interfaces/services/IEmailSender.service";
import { RegisterCustomerInput } from "../../dtos/request/customer/register-customer.dto";
import { EmailVerificationUseCaseOutputDto } from "../../dtos/response/user/email-verification.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";










export default class RegisterCustomerUseCase implements IUseCase<RegisterCustomerInput,EmailVerificationUseCaseOutputDto> {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _otpGenerate: IOtpGenerator,
        private readonly _emailSender: IEmailSender,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore
    ){}

    async execute (input:RegisterCustomerInput):Promise<EmailVerificationUseCaseOutputDto>{
        const isEmailExist = await this._userRepository.findByEmail(input.email)
        if (isEmailExist) throw new ApplicationError(ERROR_CODES.USER_EMAIL_ALREADY_EXIST,ERROR_MESSAGES.USER_MANAGEMENT.USER_WITH_EMAIL_ALREADY_EXIST,ERROR_KINDS.CONFLICT)

        const otp = this._otpGenerate.generate()

        const passwordHash = await this._passwordHasher.hash(input.password)
        const otpHash = await this._passwordHasher.hash(otp)
        const registrationId  = randomUUID()
        
        const registrationTtl = 10 * 60
        const otpExpiresIn = 60
        const otpExpiresAt = Date.now() + otpExpiresIn * 1000
        const path = APPLICATION_CONSTANTS.USER_MANAGEMENT.LOGIN
        await this._pendingRegistrationStore.save(registrationId,{
            name:input.name,
            email:input.email,
            passwordHash,
            otpHash,
            attempts:0,
            path,
            otpExpiresAt,
            
            for:APPLICATION_CONSTANTS.USER_MANAGEMENT.CREATE_CUSTOMER,
        },
            registrationTtl
        )
        
        
        await this._emailSender.sendOtp(input.email,otp)
    
        return {registrationId,expiresIn: otpExpiresIn}
    }
}