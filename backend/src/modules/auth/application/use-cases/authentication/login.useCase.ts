import { IJwtService } from "../../../../../shared/interfaces/jwtDto.service";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IPasswordHasher } from "../../../../../shared/interfaces/services/IPasswordHasher.service";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserRepository } from "../../../domain/repositories/user.repository";
import { LoginOutputDto } from "../../dtos/response/login.dto";
import { LoginInputDto } from "../../dtos/request/login.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export default class LoginUseCase implements IUseCase<LoginInputDto, LoginOutputDto> {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _passwordHasher: IPasswordHasher,
        private readonly _jwtService: IJwtService
    ) {}

    async execute(input: LoginInputDto): Promise<LoginOutputDto> {
        const user = await this._userRepository.findByEmail(input.email);
        if (!user) {
            throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND, ERROR_MESSAGES.AUTH.USER_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const isPasswordValid = await this._passwordHasher.compare(input.password, user.passwordHash);
        if (!isPasswordValid) {
            throw new ApplicationError(ERROR_CODES.INVALID_PASSWORD, ERROR_MESSAGES.AUTH.INVALID_PASSWORD, ERROR_KINDS.AUTHORIZATION);
        }

        if (user.status === APPLICATION_CONSTANTS.AUTH.INACTIVE) {
            throw new ApplicationError(ERROR_CODES.INACTIVE_ACCOUNT, ERROR_MESSAGES.AUTH.INACTIVE_ACCOUNT, ERROR_KINDS.AUTHORIZATION);
        }
        if (user.status === APPLICATION_CONSTANTS.AUTH.BLOCKED) {
            throw new ApplicationError(ERROR_CODES.BLOCKED_ACCOUNT, ERROR_MESSAGES.AUTH.SUSPENDED_ACCOUNT_PLEASE_CHECK_YOUR_EMAIL, ERROR_KINDS.AUTHORIZATION);
        }

        const accessToken = this._jwtService.generate({
            userId: user.id,
            role: user.role
        });

        const refreshToken = this._jwtService.generateRefreshToken({
            userId: user.id,
            role: user.role
        });

        return {
            accessToken,
            refreshToken,
            isExist: user
        };
    }
}