import { randomUUID } from "node:crypto"
import { ApplicationError } from "../../../../../shared/errors/applicationError"
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase"

import { IUserRepository } from "../../../domain/repositories/user.repository"
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service"
import { IOtpGenerator } from "../../../../../shared/interfaces/services/IOtpGenerator.service"
import { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store"
import { IEmailSender } from "../../../../../shared/interfaces/services/IEmailSender.service"
import { UpdateEmailUseCaseOutputDto } from "../../dtos/response/update-email.dto"
import { UpdateEmailUseCaseInputDto } from "../../dtos/request/update-email.dto"
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";







export default class UpdateEmailUseCase implements IUseCase<UpdateEmailUseCaseInputDto, UpdateEmailUseCaseOutputDto> {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _otpGenerate: IOtpGenerator,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _emailSender: IEmailSender
    ) { }

    async execute(input: UpdateEmailUseCaseInputDto): Promise<UpdateEmailUseCaseOutputDto> {

        const user = await this._userRepository.findById(input.userId)

        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND,ERROR_MESSAGES.AUTH.USER_NOT_FOUND_2,ERROR_KINDS.NOT_FOUND)

        if (user?.email === input.email) throw new ApplicationError(ERROR_CODES.ALREADY_VERIFIED, ERROR_MESSAGES.AUTH.ALREADY_VERIFIED, ERROR_KINDS.CONFLICT)

        const isEmailExist = await this._userRepository.findByEmail(input.email)
        
        if (isEmailExist) throw new ApplicationError(ERROR_CODES.USER_ALREADY_EXIST, ERROR_MESSAGES.AUTH.USER_WITH_EMAIL_ALREADY_EXIST, ERROR_KINDS.CONFLICT)
        
        const otp = this._otpGenerate.generate()
        const otpHash = await this._passwordHasher.hash(otp)

        const registrationId = randomUUID()

        const registrationTtl = 10 * 60
        const otpExpiresIn = 60
        const otpExpiresAt = Date.now() + otpExpiresIn * 1000

        const path = APPLICATION_CONSTANTS.AUTH.SETTINGS

        const forPath = APPLICATION_CONSTANTS.AUTH.UPDATE

        await this._pendingRegistrationStore.save(registrationId, {
            name: APPLICATION_CONSTANTS.AUTH.EMPTY,
            email: input.email,
            otpHash,
            attempts: 0,
            path,
            otpExpiresAt,
            for: forPath,
            userId: input.userId
        },
            registrationTtl
        )


        await this._emailSender.sendOtp(input.email, otp)

        return { registrationId, expiresIn: otpExpiresIn }
    }
}