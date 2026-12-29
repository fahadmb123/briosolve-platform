import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IPendingCustomerRegistration, IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store"
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service";
import { ICustomerRepository } from "../../../domain/repositories/customer.respository";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserRepository } from "../../../domain/repositories/user.repository";
import { OtpVarificationInput } from "../../dtos/request/otp-verification.dto";
import { UserResponseDto } from "../../dtos/response/user.dto";
import { UserMapper } from "../../mappers/user.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";



export default class OtpVarificationUseCase implements IUseCase<OtpVarificationInput,{response:UserResponseDto | IPendingCustomerRegistration,for:string, email:string, path?:string}>{
    constructor(
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _customerRepository: ICustomerRepository,
        private readonly _userRepository: IUserRepository
    ){}

    async execute ({registrationId,otp}:OtpVarificationInput):Promise<{response:UserResponseDto | IPendingCustomerRegistration,for:string,email:string,path?:string}>{
        const data = await this._pendingRegistrationStore.get(registrationId)

        if (!registrationId || !data) throw new ApplicationError(ERROR_CODES.REGISTRATION_EXPIRED,ERROR_MESSAGES.AUTH.REGISTRATION_SESSION_EXPIRED,ERROR_KINDS.AUTHENTICATION)

        if (data.otpExpiresAt && Date.now() > data.otpExpiresAt) throw new ApplicationError(ERROR_CODES.OTP_EXPIRED,ERROR_MESSAGES.AUTH.OTP_EXPIRED,ERROR_KINDS.AUTHENTICATION)

        const isMatch = await this._passwordHasher.compare(otp,data?.otpHash!)

        if (!isMatch) throw new ApplicationError(ERROR_CODES.INVALID_OTP,ERROR_MESSAGES.AUTH.INVALID_OTP,ERROR_KINDS.AUTHENTICATION)

        let response

        switch (data?.for) {
            case APPLICATION_CONSTANTS.AUTH.CREATE_CUSTOMER:
                response = UserMapper.toDto(await this._customerRepository.createCustomer({
                    name: data.name,
                    email: data.email,
                    password: data.passwordHash!
                })) as UserResponseDto
                await this._pendingRegistrationStore.delete(registrationId)
                break;
            case APPLICATION_CONSTANTS.AUTH.FORGOT_PASSWORD:
                response = data
                break;
            case APPLICATION_CONSTANTS.AUTH.UPDATE:
                response = data
                if (data.userId) {
                    await this._userRepository.update(data.userId, { email: data.email })
                }
                await this._pendingRegistrationStore.delete(registrationId)
                break;
            case APPLICATION_CONSTANTS.AUTH.UPDATE_PHONE:
                response = data
                if (data.userId) {
                    await this._userRepository.update(data.userId, { phone: data.phone })
                }
                await this._pendingRegistrationStore.delete(registrationId)
                break;
            case APPLICATION_CONSTANTS.AUTH.CREATE_PROVIDER:
                response = data;
                await this._pendingRegistrationStore.save(registrationId, { ...data, isVerified: true } as never, 15 * 60);
                break;
            case APPLICATION_CONSTANTS.AUTH.BECOME_PROVIDER:
                response = data;
                await this._pendingRegistrationStore.save(registrationId, { ...data, isVerified: true } as never, 15 * 60);
                break;
            case APPLICATION_CONSTANTS.AUTH.BECOME_CUSTOMER:
                response = data;
                await this._pendingRegistrationStore.save(registrationId, { ...data, isVerified: true } as never, 15 * 60);
                break;
            case APPLICATION_CONSTANTS.AUTH.REACTIVATE_ACCOUNT:
                response = data;
                await this._pendingRegistrationStore.save(registrationId, { ...data, isVerified: true } as never, 15 * 60);
                break;
        }

        return { response: response!, for: data?.for, email: data.email, path: data?.path }
    }
}