import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service";
import { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserRepository } from "../../../domain/repositories/user.repository";
import { ResetPasswordDto } from "../../dtos/request/reset-password.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";






export default class ResetPasswordUseCase implements IUseCase<ResetPasswordDto, void> {
    constructor(
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _userRepository: IUserRepository
    ) {}

    async execute(input:ResetPasswordDto): Promise<void> {
       
        if (!input.registrationId) throw new ApplicationError(ERROR_CODES.REGISTRATION_EXPIRED, ERROR_MESSAGES.AUTH.REGISTRATION_SESSION_EXPIRED, ERROR_KINDS.AUTHENTICATION)

        const data = await this._pendingRegistrationStore.get(input.registrationId)

        if (!data) throw new ApplicationError(ERROR_CODES.REGISTRATION_EXPIRED, ERROR_MESSAGES.AUTH.REGISTRATION_SESSION_EXPIRED, ERROR_KINDS.AUTHENTICATION)
        
        const user = await this._userRepository.findByEmail(data.email)

        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND, ERROR_MESSAGES.AUTH.USER_NOT_FOUND,ERROR_KINDS.NOT_FOUND)

        const passwordHash = await this._passwordHasher.hash(input.password)

        await this._userRepository.updatePassword(user.id,passwordHash)

        await this._pendingRegistrationStore.delete(input.registrationId)

        return 
    }
}
