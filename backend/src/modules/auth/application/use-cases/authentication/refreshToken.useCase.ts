import { IJwtService } from "../../../../../shared/interfaces/jwtDto.service";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserRepository } from "../../../domain/repositories/user.repository";
import { RefreshTokenOutputDto } from "../../dtos/response/refresh-token.dto";
import { RefreshTokenInputDto } from "../../dtos/request/refresh-token.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export default class RefreshTokenUseCase implements IUseCase<RefreshTokenInputDto, RefreshTokenOutputDto> {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _jwtService: IJwtService
    ) {}

    async execute(input: RefreshTokenInputDto): Promise<RefreshTokenOutputDto> {
        if (!input.refreshToken) {
            throw new ApplicationError(ERROR_CODES.TOKEN_REQUIRED, ERROR_MESSAGES.AUTH.REFRESH_TOKEN_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        let payload;
        try {
            payload = this._jwtService.verifyRefreshToken(input.refreshToken);
        } catch {
            throw new ApplicationError(ERROR_CODES.INVALID_TOKEN, ERROR_MESSAGES.AUTH.INVALID_OR_EXPIRED_REFRESH_TOKEN, ERROR_KINDS.AUTHENTICATION);
        }

        const user = await this._userRepository.findById(payload.userId);
        if (!user) {
            throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND, ERROR_MESSAGES.AUTH.USER_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (user.status === APPLICATION_CONSTANTS.AUTH.INACTIVE) {
            throw new ApplicationError(ERROR_CODES.INACTIVE_ACCOUNT, ERROR_MESSAGES.AUTH.INACTIVE_ACCOUNT, ERROR_KINDS.AUTHORIZATION);
        }
        if (user.status === APPLICATION_CONSTANTS.AUTH.BLOCKED) {
            throw new ApplicationError(ERROR_CODES.BLOCKED_ACCOUNT, ERROR_MESSAGES.AUTH.YOUR_ACCOUNT_HAS_BEEN_BLOCKED, ERROR_KINDS.AUTHORIZATION);
        }

        const accessToken = this._jwtService.generate({
            userId: user.id,
            role: user.role
        });

        const newRefreshToken = this._jwtService.generateRefreshToken({
            userId: user.id,
            role: user.role
        });

        return {
            accessToken,
            refreshToken: newRefreshToken
        };
    }
}
