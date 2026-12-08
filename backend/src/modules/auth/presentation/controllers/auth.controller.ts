import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { Response, Request } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { IUserTokenPayload } from "../../../../shared/interfaces/IToken";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { accessTokenCookie, refreshTokenCookie, clearAccessTokenCookieOptions, clearRefreshTokenCookieOptions, registrationCookie } from "../../../../shared/utils/cookieConfig";
import { UserMapper } from "../../application/mappers/user.mapper";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { LoginOutputDto } from "../../application/dtos/response/login.dto";
import { LoginInputDto } from "../../application/dtos/request/login.dto";
import { EmailVerificationUseCaseInputDto } from "../../application/dtos/request/email-verification.dto";
import { EmailVerificationUseCaseOutputDto } from "../../application/dtos/response/email-verification.dto";
import { UpdateEmailUseCaseOutputDto } from "../../application/dtos/response/update-email.dto";
import { UpdateEmailUseCaseInputDto } from "../../application/dtos/request/update-email.dto";
import { RefreshTokenInputDto } from "../../application/dtos/request/refresh-token.dto";
import { RefreshTokenOutputDto } from "../../application/dtos/response/refresh-token.dto";
import { LogoutInputDto } from "../../application/dtos/request/logout.dto";
import { UserResponseDto } from "../../application/dtos/response/user.dto";
import { HEADER_NAMES, COOKIE_NAMES, ERROR_CODES, ERROR_KINDS, STRING_LITERALS } from "../../../../shared/constants/http";
import { OTP_PURPOSES } from "../../../../shared/constants/domain";

export class AuthController extends BaseController {
    constructor(
        private readonly _loginUseCase: IUseCase<LoginInputDto, LoginOutputDto>,
        private readonly _getMeUseCase: IUseCase<IUserTokenPayload, UserResponseDto>,
        private readonly _emailVerification: IUseCase<EmailVerificationUseCaseInputDto, EmailVerificationUseCaseOutputDto>,
        private readonly _updateEmailUseCase: IUseCase<UpdateEmailUseCaseInputDto, UpdateEmailUseCaseOutputDto>,
        private readonly _refreshTokenUseCase: IUseCase<RefreshTokenInputDto, RefreshTokenOutputDto>,
        private readonly _logoutUseCase: IUseCase<LogoutInputDto, void>
    ) {
        super();
    }

    login = async (req: Request, res: Response) => {
        const response = await this._loginUseCase.execute({
            email: req.body.email,
            password: req.body.password,
            userAgent: req.headers[HEADER_NAMES.USER_AGENT] || null,
            ipAddress: req.ip || null
        });

        res.cookie(COOKIE_NAMES.ACCESS_TOKEN, response.accessToken, accessTokenCookie);
        res.cookie(COOKIE_NAMES.REFRESH_TOKEN, response.refreshToken, refreshTokenCookie);

        return this.sendSuccess(res, RESPONSE_MESSAGES.AUTH.AUTHENTICATED, {
            accessToken: response.accessToken,
            user: UserMapper.toDto(response.isExist)
        });
    };

    refresh = async (req: Request, res: Response) => {
        const refreshToken = req.cookies.refresh_token;

        if (!refreshToken) {
            throw new ApplicationError(ERROR_CODES.TOKEN_REQUIRED, ERROR_MESSAGES.AUTH.REFRESH_TOKEN_IS_REQUIRED, ERROR_KINDS.AUTHENTICATION);
        }

        const response = await this._refreshTokenUseCase.execute({
            refreshToken,
            userAgent: req.headers[HEADER_NAMES.USER_AGENT] || null,
            ipAddress: req.ip || null
        });

        res.cookie(COOKIE_NAMES.ACCESS_TOKEN, response.accessToken, accessTokenCookie);
        res.cookie(COOKIE_NAMES.REFRESH_TOKEN, response.refreshToken, refreshTokenCookie);

        return this.sendSuccess(res, RESPONSE_MESSAGES.AUTH.TOKEN_REFRESHED_SUCCESSFULLY);
    };

    logout = async (req: Request, res: Response) => {
        const refreshToken = req.cookies.refresh_token;

        if (refreshToken) {
            await this._logoutUseCase.execute({ refreshToken });
        }

        res.clearCookie(COOKIE_NAMES.ACCESS_TOKEN, clearAccessTokenCookieOptions);
        res.clearCookie(COOKIE_NAMES.REFRESH_TOKEN, clearRefreshTokenCookieOptions);

        return this.sendSuccess(res, RESPONSE_MESSAGES.AUTH.LOGGED_OUT);
    };

    getMe = async (req: Request, res: Response) => {
        const user = req.user!;
        const response = await this._getMeUseCase.execute(user);

        return this.sendSuccess(res, RESPONSE_MESSAGES.AUTH.SUCCESS, response);
    };

    emailVerify = async (req: Request, res: Response) => {
        const work = req.query.work || STRING_LITERALS.EMPTY;
        let response = null;

        if (work === OTP_PURPOSES.UPDATE) {
            const user = req.user!;
            response = await this._updateEmailUseCase.execute({ email: req.body.email, userId: user.userId });
        } else {
            response = await this._emailVerification.execute({ email: req.body.email });
        }

        res.cookie(COOKIE_NAMES.REGISTRATION_ID, response.registrationId, registrationCookie);

        return this.sendSuccess(res, RESPONSE_MESSAGES.AUTH.OTP_SENT_SUCCESSFULLY, { expiresIn: response.expiresIn });
    };
}
