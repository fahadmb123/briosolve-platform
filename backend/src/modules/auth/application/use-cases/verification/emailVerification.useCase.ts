import { randomUUID } from "crypto"
import { IUserRepository } from "../../../domain/repositories/user.repository"
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service"
import { ApplicationError } from "../../../../../shared/errors/applicationError"
import { IOtpGenerator } from "../../../../../shared/interfaces/services/IOtpGenerator.service"
import { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store"
import { IEmailSender } from "../../../../../shared/interfaces/services/IEmailSender.service"
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase"
import { EmailVerificationUseCaseOutputDto } from "../../dtos/response/email-verification.dto"
import { EmailVerificationUseCaseInputDto } from "../../dtos/request/email-verification.dto"
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";




export default class EmailVerificationUseCase implements IUseCase<EmailVerificationUseCaseInputDto,EmailVerificationUseCaseOutputDto>{
    constructor(
        private readonly _customerRepository: IUserRepository,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _otpGenerate: IOtpGenerator,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _emailSender: IEmailSender
    ){}

    async execute (input:EmailVerificationUseCaseInputDto):Promise<EmailVerificationUseCaseOutputDto>{
        const user = await this._customerRepository.findByEmail(input.email)
        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND,ERROR_MESSAGES.AUTH.USER_NOT_FOUND_2,ERROR_KINDS.NOT_FOUND)

        const customer = await this._customerRepository.findById(user.id)
        if (!customer) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND,ERROR_MESSAGES.AUTH.USER_NOT_FOUND_2,ERROR_KINDS.NOT_FOUND)

        if (customer.status === APPLICATION_CONSTANTS.AUTH.BLOCKED) throw new ApplicationError(ERROR_CODES.BLOCKED_ACCOUNT,ERROR_MESSAGES.AUTH.USER_IS_BLOCKED,ERROR_KINDS.AUTHORIZATION)
        const otp = this._otpGenerate.generate()

        const otpHash = await this._passwordHasher.hash(otp)
        const registrationId  = randomUUID()
        
        const registrationTtl = 10 * 60
        const otpExpiresIn = 60
        const otpExpiresAt = Date.now() + otpExpiresIn * 1000

        const path = APPLICATION_CONSTANTS.AUTH.RESET_PASSWORD

        const forPath =  APPLICATION_CONSTANTS.AUTH.FORGOT_PASSWORD

        await this._pendingRegistrationStore.save(registrationId,{
            name:user.name,
            email:input.email,
            otpHash,
            attempts:0,
            path,
            otpExpiresAt,
            for:forPath,
        },
            registrationTtl
        )

        
        await this._emailSender.sendOtp(input.email,otp)
    
        return {registrationId,expiresIn: otpExpiresIn}
    }
}