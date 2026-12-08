import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { NextFunction, Request, Response } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { accessTokenCookie, registrationCookie } from "../../../../shared/utils/cookieConfig";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { IGetProvidersUseCase } from "../../application/interfaces/use-cases/providers/get-providers.interface";
import { UserMapper } from "../../application/mappers/user.mapper";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ImageUploadService } from "../../../../shared/interfaces/services/IImageUpload.service";
import { UserResponseDto } from "../../application/dtos/response/user/user-dto";
import { RegisterProviderInput } from "../../application/dtos/request/provider/register-provider.dto";
import { EmailVerificationUseCaseOutputDto } from "../../application/dtos/response/user/email-verification.dto";
import { UpdateProviderProfileInputDto } from "../../application/dtos/request/provider/update-provider-profile.dto";
import { SetProviderAvailabilityInputDto } from "../../application/dtos/request/provider/set-provider-availability.dto";
import { GetProviderAvailabilityInputDto } from "../../application/dtos/request/provider/get-provider-availability.dto";
import { GetAvailabilityOverridesInputDto } from "../../application/dtos/request/provider/get-availability-override.dto";
import { CreateAvailabilityOverrideInputDto } from "../../application/dtos/request/provider/create-availability-override.dto";
import { DeleteAvailabilityOverrideInputDto } from "../../application/dtos/request/provider/delete-availability-override.dto";
import { ProviderAvailabilityResponseDto } from "../../application/dtos/response/provider/provider-availability.dto";
import { ProviderAvailabilityOverrideResponseDto } from "../../application/dtos/response/provider/provider-availability-override.dto";
import { CompleteProviderRegistrationInput } from "../../application/dtos/request/provider/complete-provider-registration.dto";
import { BecomeCustomerInputDto } from "../../application/dtos/request/onboading/become-customer.dto";
import { IJwtService } from "../../../../shared/interfaces/jwtDto.service";
import { IProviderRepository } from "../../domain/repositories/IProviderRepository";
import { COOKIE_NAMES, ERROR_CODES, ERROR_KINDS, UPLOAD_FOLDERS, STRING_LITERALS } from "../../../../shared/constants/http";
import { USER_ROLES, ACCOUNT_STATUS } from "../../../../shared/constants/domain";

export class ProviderController extends BaseController {
    constructor(
        private readonly _preRegisterProviderUseCase: IUseCase<RegisterProviderInput, EmailVerificationUseCaseOutputDto>,
        private readonly _registerProviderUseCase: IUseCase<CompleteProviderRegistrationInput, UserResponseDto>,
        private readonly _updateProviderProfileUseCase: IUseCase<UpdateProviderProfileInputDto, void>,
        private readonly _setProviderAvailabilityUseCase: IUseCase<SetProviderAvailabilityInputDto, ProviderAvailabilityResponseDto[]>,
        private readonly _getProviderAvailabilityUseCase: IUseCase<GetProviderAvailabilityInputDto, ProviderAvailabilityResponseDto[]>,
        private readonly _getProviderAvailabilityOverridesUseCase: IUseCase<GetAvailabilityOverridesInputDto, ProviderAvailabilityOverrideResponseDto[]>,
        private readonly _createProviderAvailabilityOverrideUseCase: IUseCase<CreateAvailabilityOverrideInputDto, ProviderAvailabilityOverrideResponseDto>,
        private readonly _deleteProviderAvailabilityOverrideUseCase: IUseCase<DeleteAvailabilityOverrideInputDto, void>,
        private readonly _sendBecomeCustomerOtpUseCase: IUseCase<string, { registrationId: string; expiresIn: number }>,
        private readonly _imageUploadService: ImageUploadService,
        private readonly _getProvidersUseCase: IGetProvidersUseCase,
        private readonly _becomeCustomerUseCase: IUseCase<BecomeCustomerInputDto, void>,
        private readonly _jwtService: IJwtService,
        private readonly _providerRepository?: IProviderRepository
    ) { super(); }

    getProviders = async (req: Request, res: Response, next: NextFunction) => {
        const currentUser = req.user;
        const isCustomer = currentUser?.role === USER_ROLES.CUSTOMER;

        const response = await this._getProvidersUseCase.execute({
            page: Number(req.query.page) || 1,
            limit: Number(req.query.limit) || (isCustomer ? 12 : 10),
            filter: isCustomer ? ACCOUNT_STATUS.ACTIVE : (req.query.filter as string | undefined),
            search: req.query.search as string | undefined
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.SUCCESS, {
            users: response.users.map(u => UserMapper.toDto(u)),
            total: response.total,
            totalPages: response.totalPages
        });
    }

    preRegister = async (req: Request, res: Response, next: NextFunction) => {
        const response = await this._preRegisterProviderUseCase.execute(req.body);

        res.cookie(COOKIE_NAMES.REGISTRATION_ID, response.registrationId, registrationCookie);

        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.OTP_SENT_SUCCESSFULLY, { expiresIn: response.expiresIn });
    }

    register = async (req: Request, res: Response, next: NextFunction) => {
        const registrationId = req.cookies.registration_id;
        if (!registrationId) {
            return this.sendError(res, ERROR_MESSAGES.USER_MANAGEMENT.REGISTRATION_SESSION_EXPIRED_PLEASE_START_OVER, 401);
        }

        const payload: CompleteProviderRegistrationInput = {
            registrationId,
            services: req.body.services,
            experience: req.body.experience,
            bio: req.body.bio
        };

        const user = await this._registerProviderUseCase.execute(payload);

        res.clearCookie(COOKIE_NAMES.REGISTRATION_ID);

        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.PROVIDER_ACCOUNT_CREATED_SUCCESSFULLY_PLEASE_SIGN_IN_TO_CONT, {
            user: UserMapper.toDto(user)
        });
    }

    updateProfile = async (req: Request, res: Response, next: NextFunction) => {
        await this._updateProviderProfileUseCase.execute({ id: req.user?.userId!, data: req.body });
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.UPDATED);
    }

    getAvailability = async (req: Request, res: Response, next: NextFunction) => {
        const data = await this._getProviderAvailabilityUseCase!.execute({ userId: req.user?.userId! });
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.PROVIDER_AVAILABILITY_FETCHED_SUCCESSFULLY, data);
    }

    setAvailability = async (req: Request, res: Response, next: NextFunction) => {
        const data = await this._setProviderAvailabilityUseCase!.execute({
            userId: req.user?.userId!,
            slots: req.body.slots
        });
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.UPDATED, data);
    }

    getAvailabilityOverrides = async (req: Request, res: Response, next: NextFunction) => {
        const data = await this._getProviderAvailabilityOverridesUseCase!.execute({ userId: req.user?.userId! });
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.OVERRIDES_FETCHED_SUCCESSFULLY, data);
    }

    createAvailabilityOverride = async (req: Request, res: Response, next: NextFunction) => {
        const data = await this._createProviderAvailabilityOverrideUseCase!.execute({
            userId: req.user?.userId!,
            override_date: req.body.override_date,
            type: req.body.type,
            start_time: req.body.start_time,
            end_time: req.body.end_time,
            reason: req.body.reason
        });
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.OVERRIDE_CREATED_SUCCESSFULLY, data);
    }

    deleteAvailabilityOverride = async (req: Request, res: Response, next: NextFunction) => {
        await this._deleteProviderAvailabilityOverrideUseCase!.execute({
            userId: req.user?.userId!,
            overrideId: req.params.id as string
        });
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.DELETED);
    }

    uploadProfileImage = async (req: Request, res: Response, next: NextFunction) => {
        if (!req.file) throw new ApplicationError(ERROR_CODES.NO_DATA, ERROR_MESSAGES.USER_MANAGEMENT.NO_IMAGE_UPLOADED, ERROR_KINDS.NOT_FOUND);

        if (this._providerRepository) {
            const existing = await this._providerRepository.findById(req.user?.userId!);
            if (existing?.profile_image) {
                await this._imageUploadService!.deleteImageByUrl(existing.profile_image);
            }
        }
    
        const key = await this._imageUploadService!.uploadImage(req.file.buffer, UPLOAD_FOLDERS.PROFILES);

        await this._updateProviderProfileUseCase.execute({
            id: req.user?.userId!,
            data: { profile_image: key }
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.UPDATED, { profile_image: key });
    }

    deleteProfileImage = async (req: Request, res: Response, next: NextFunction) => {
        if (this._providerRepository) {
            const existing = await this._providerRepository.findById(req.user?.userId!);
            if (existing?.profile_image) {
                await this._imageUploadService!.deleteImageByUrl(existing.profile_image);
            }
        }

        await this._updateProviderProfileUseCase.execute({
            id: req.user?.userId!,
            data: { profile_image: STRING_LITERALS.EMPTY }
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.DELETED, { profile_image: null });
    }

    sendBecomeCustomerOtp = async (req:Request,res:Response,next:NextFunction) => {
        const userId = req.user!.userId
        const response = await this._sendBecomeCustomerOtpUseCase.execute(userId)
        res.cookie(COOKIE_NAMES.REGISTRATION_ID, response.registrationId, registrationCookie)
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.OTP_SENT_SUCCESSFULLY, { expiresIn: response.expiresIn })
    }

    becomeCustomer = async (req:Request,res:Response,next:NextFunction) => {
        try {
            const user = req.user!
            const registrationId = req.cookies.registration_id
            await this._becomeCustomerUseCase.execute({registrationId})
            
            const newToken = await this._jwtService.generate({ userId: user.userId, role: USER_ROLES.CUSTOMER })
            res.cookie(COOKIE_NAMES.ACCESS_TOKEN, newToken, accessTokenCookie)
            if (registrationId) res.clearCookie(COOKIE_NAMES.REGISTRATION_ID)
            return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.SWITCHED_TO_CUSTOMER)
        } catch (err) {
            console.error(ERROR_MESSAGES.USER_MANAGEMENT.BECOME_PROVIDER_LOG_PREFIX, err)
            next(err)
        }
    }
}
