import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { Request,Response } from "express"
import { accessTokenCookie } from "../../../../shared/utils/cookieConfig"
import { BaseController } from "../../../../shared/base/controller/baseController"
import { registrationCookie } from "../../../../shared/utils/cookieConfig"
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { UserMapper } from "../../application/mappers/user.mapper"
import { ImageUploadService } from "../../../../shared/interfaces/services/IImageUpload.service"
import { ApplicationError } from "../../../../shared/errors/applicationError"
import { IJwtService } from "../../../../shared/interfaces/jwtDto.service"
import { IGetCustomersUseCase } from "../../application/interfaces/use-cases/customers/get-customers.interface"
import { EmailVerificationUseCaseOutputDto } from "../../application/dtos/response/user/email-verification.dto"
import { UpdateCustomerProfileInputDto } from "../../application/dtos/request/customer/update-customer-profile.dto"
import { RegisterCustomerInput } from "../../application/dtos/request/customer/register-customer.dto"
import { BecomeProviderInput } from "../../application/dtos/request/onboading/become-provider.dto"
import { GetNearbyProvidersDto } from "../../application/dtos/request/customer/get-nearby-providers.dto";
import { GetNearbyProvidersOutputDto } from "../../application/dtos/response/customer/get-nearby-providers-output.dto";
import { GetProviderPublicProfileDto } from "../../application/dtos/request/customer/get-provider-public-profile.dto";
import { GetProviderPublicProfileOutputDto } from "../../application/dtos/response/customer/get-provider-public-profile-output.dto";
import { ICustomerRepository } from "../../domain/repositories/ICustomerRespository";
import { COOKIE_NAMES, ERROR_CODES, ERROR_KINDS, UPLOAD_FOLDERS, STRING_LITERALS } from "../../../../shared/constants/http";
import { USER_ROLES } from "../../../../shared/constants/domain";

export class CustomerController extends BaseController{
    constructor (
        private readonly _getCustomersUseCase: IGetCustomersUseCase,
        private readonly _registerCustomerUseCase: IUseCase<RegisterCustomerInput, EmailVerificationUseCaseOutputDto>,
        private readonly _updateCustomerProfileUseCase: IUseCase<UpdateCustomerProfileInputDto, void>,
        private readonly _imageUploadService: ImageUploadService,
        private readonly _sendBecomeProviderOtpUseCase: IUseCase<string, { registrationId: string; expiresIn: number }>,
        private readonly _becomeProviderUseCase: IUseCase<BecomeProviderInput, void>,
        private readonly _jwtService: IJwtService,
        private readonly _getNearbyProvidersUseCase: IUseCase<GetNearbyProvidersDto, GetNearbyProvidersOutputDto>,
        private readonly _getProviderPublicProfileUseCase: IUseCase<GetProviderPublicProfileDto, GetProviderPublicProfileOutputDto>,
        private readonly _customerRepository?: ICustomerRepository
    ) {super()}

    register = async (req:Request,res:Response) => {
        const response = await this._registerCustomerUseCase.execute(req.body)

        res.cookie(COOKIE_NAMES.REGISTRATION_ID,response.registrationId,registrationCookie)

        return this.sendSuccess(res,RESPONSE_MESSAGES.USER_MANAGEMENT.OTP_SENT_SUCCESSFULLY,{expiresIn: response.expiresIn})
    }

    getCustomers = async (req:Request,res:Response) => {
        const response = await this._getCustomersUseCase.execute({
            page:Number(req.query.page) || 1,
            limit:Number(req.query.limit) || 10,
            filter:req.query.filter as string | undefined,
            search:req.query.search as string | undefined
        })

        return this.sendSuccess(res,RESPONSE_MESSAGES.USER_MANAGEMENT.SUCCESS,{
            users: response.users.map(u => UserMapper.toDto(u)),
            total: response.total,
            totalPages: response.totalPages
        })
    }

    updateProfile = async (req:Request,res:Response) => {
        await this._updateCustomerProfileUseCase.execute({id:req.user?.userId!,data:req.body})

        return this.sendSuccess(res,RESPONSE_MESSAGES.USER_MANAGEMENT.UPDATED)
    }
    
    uploadProfileImage = async (req:Request,res:Response) => {
        if (!req.file) throw new ApplicationError(ERROR_CODES.NO_DATA,ERROR_MESSAGES.USER_MANAGEMENT.NO_IMAGE_UPLOADED,ERROR_KINDS.NOT_FOUND)

        if (this._customerRepository) {
            const existing = await this._customerRepository.findById(req.user?.userId!);
            if (existing?.profile_image) {
                await this._imageUploadService.deleteImageByUrl(existing.profile_image);
            }
        }

        const key = await this._imageUploadService.uploadImage(req.file.buffer, UPLOAD_FOLDERS.PROFILES)
        
        await this._updateCustomerProfileUseCase.execute({
            id: req.user?.userId!, 
            data: { profile_image: key }
        })

        return this.sendSuccess(res,RESPONSE_MESSAGES.USER_MANAGEMENT.UPDATED, { profile_image: key })
    }
    
    deleteProfileImage = async (req:Request,res:Response) => {
        const { imageUrl } = req.body;

        if (this._customerRepository) {
            const existing = await this._customerRepository.findById(req.user?.userId!);
            if (existing?.profile_image) {
                await this._imageUploadService.deleteImageByUrl(existing.profile_image);
            } else if (imageUrl) {
                await this._imageUploadService.deleteImageByUrl(imageUrl);
            }
        } else if (imageUrl) {
            await this._imageUploadService.deleteImageByUrl(imageUrl);
        }

        await this._updateCustomerProfileUseCase.execute({
            id: req.user?.userId!, 
            data: { profile_image: STRING_LITERALS.EMPTY }
        })

        return this.sendSuccess(res,RESPONSE_MESSAGES.USER_MANAGEMENT.DELETED, { profile_image: null })
    }

    sendBecomeProviderOtp = async (req:Request,res:Response) => {
        const userId = req.user!.userId
        const response = await this._sendBecomeProviderOtpUseCase.execute(userId)
        res.cookie(COOKIE_NAMES.REGISTRATION_ID, response.registrationId, registrationCookie)
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.OTP_SENT_SUCCESSFULLY, { expiresIn: response.expiresIn })
    }

    becomeProvider = async (req:Request,res:Response) => {
        const user = req.user!
        const registrationId = req.cookies.registration_id
        const { businessName, experience, bio, services } = req.body
        await this._becomeProviderUseCase.execute({ registrationId, businessName, experience, bio, services })
        
        const newToken = await this._jwtService.generate({ userId: user.userId, role: USER_ROLES.PROVIDER })
        res.cookie(COOKIE_NAMES.ACCESS_TOKEN, newToken, accessTokenCookie)
        if (registrationId) res.clearCookie(COOKIE_NAMES.REGISTRATION_ID)
        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.SWITCHED_TO_PROVIDER)
    }

    getNearbyProviders = async (req: Request, res: Response) => {
        const user = req.user!;
        const response = await this._getNearbyProvidersUseCase.execute({
            userId: user.userId,
            page: Number(req.query.page) || 1,
            limit: Number(req.query.limit) || 12,
            search: req.query.search as string | undefined,
            radius: req.query.radius ? Number(req.query.radius) : undefined
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.NEARBY_PROVIDERS_FETCHED_SUCCESSFULLY, response);
    }

    getProviderPublicProfile = async (req: Request, res: Response) => {
        const user = req.user;
        const providerId = req.params.id as string;
        const response = await this._getProviderPublicProfileUseCase.execute({
            providerId,
            customerId: user?.userId
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.USER_MANAGEMENT.PROVIDER_PROFILE_FETCHED_SUCCESSFULLY, response);
    }
}