import { ApplicationError } from "../../../../../shared/errors/applicationError"
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service"
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase"
import { IUserRepository } from "../../../domain/repositories/user.repository"
import { UpdatePasswordInputDto } from "../../dtos/request/update-password.dto"
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";







export default class UpdatePasswordUseCase implements IUseCase<UpdatePasswordInputDto, void> {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _passwordHasher: IPasswordHasher
    ) { }

    async execute(input: UpdatePasswordInputDto): Promise<void> {
        const user = await this._userRepository.findById(input.id)

        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND, ERROR_MESSAGES.AUTH.USER_NOT_FOUND,ERROR_KINDS.AUTHORIZATION)
        
        const isMatch = await this._passwordHasher.compare(input.data.currentPassword,user.passwordHash)

        if (!isMatch) throw new ApplicationError(ERROR_CODES.INCORRECT_PASSWORD, ERROR_MESSAGES.AUTH.INCORRECT_PASSWORD,ERROR_KINDS.NOT_FOUND)
        
        const hashPassword = await this._passwordHasher.hash(input.data.newPassword)

        await this._userRepository.updatePassword(input.id,hashPassword)

        return 
    }
}