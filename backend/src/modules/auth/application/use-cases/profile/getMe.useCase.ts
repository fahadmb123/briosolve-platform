import { IJwtService } from "../../../../../shared/interfaces/jwtDto.service"
import { ApplicationError } from "../../../../../shared/errors/applicationError"
import { IUserTokenPayload } from "../../../../../shared/interfaces/IToken"
import { User } from "../../../domain/entities/user.entity"
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase"
import { IUserRepository } from "../../../domain/repositories/user.repository"
import { UserResponseDto } from "../../dtos/response/user.dto"
import { UserMapper } from "../../mappers/user.mapper"
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";




export default class GetMeUseCase implements IUseCase<IUserTokenPayload,UserResponseDto>{
    constructor(
        private readonly _userRepository: IUserRepository
    ){}

    async execute (user:IUserTokenPayload):Promise<UserResponseDto>{
        const foundUser = await this._userRepository.findById(user.userId)

        if (!foundUser) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND,ERROR_MESSAGES.AUTH.USER_NOT_FOUND,ERROR_KINDS.NOT_FOUND)

        return UserMapper.toDto(foundUser) as UserResponseDto
    }
}