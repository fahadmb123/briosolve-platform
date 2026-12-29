import { randomUUID } from "node:crypto";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IOtpGenerator } from "../../../../../shared/interfaces/services/IOtpGenerator.service";
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service";
import { ISmsService } from "../../../../../shared/interfaces/services/ISms.service";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { IUserRepository } from "../../../domain/repositories/user.repository";
import { SendSmsOtpUseCaseOutputDto } from "../../dtos/response/send-sms-otp.dto";
import { SendSmsOtpUseCaseInputDto } from "../../dtos/request/send-sms-otp.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";





export class SendSmsOtpUseCase implements IUseCase<SendSmsOtpUseCaseInputDto,SendSmsOtpUseCaseOutputDto>{
    constructor (
        private readonly _smsService: ISmsService,
        private readonly _otpGenerate: IOtpGenerator,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _userRepository: IUserRepository
    ){}
    async execute(input:SendSmsOtpUseCaseInputDto):Promise<SendSmsOtpUseCaseOutputDto>{
        const user = await this._userRepository.findById(input.id)

        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND,ERROR_MESSAGES.AUTH.USER_NOT_FOUND_2,ERROR_KINDS.NOT_FOUND)

        if(user.phone === input.phone) throw new ApplicationError(ERROR_CODES.ALREADY_VERIFIED,ERROR_MESSAGES.AUTH.ALREADY_VERIFIED,ERROR_KINDS.CONFLICT)

        const isPhoneExist = await this._userRepository.findByPhone(input.phone)
                
        if (isPhoneExist) throw new ApplicationError(ERROR_CODES.USER_ALREADY_EXIST, ERROR_MESSAGES.AUTH.USER_WITH_MOBILE_ALREADY_EXIST, ERROR_KINDS.CONFLICT)

        const otp = this._otpGenerate.generate()

        const otpHash = await this._passwordHasher.hash(otp)
        const registrationId  = randomUUID()
        
        const registrationTtl = 10 * 60
        const otpExpiresIn = 60
        const otpExpiresAt = Date.now() + otpExpiresIn * 1000

        const forPath =  APPLICATION_CONSTANTS.AUTH.UPDATE_PHONE

        await this._pendingRegistrationStore.save(registrationId,{
            name:user.name,
            email:user.email,
            phone:input.phone,
            otpHash,
            attempts:0,
            path:input.path,
            otpExpiresAt,
            for:forPath,
            userId: input.id
        },
            registrationTtl
        )

        
        await this._smsService.sendOtp(input.phone,otp)
    
        return {registrationId,expiresIn: otpExpiresIn}
    }
}