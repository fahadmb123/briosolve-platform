import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { Response,Request } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { registrationCookie } from "../../../../shared/utils/cookieConfig";
import { ResetPasswordDto } from "../../application/dtos/request/reset-password.dto";
import { SendSmsOtpUseCaseOutputDto } from "../../application/dtos/response/send-sms-otp.dto";
import { UpdatePasswordInputDto } from "../../application/dtos/request/update-password.dto";
import { SendSmsOtpUseCaseInputDto } from "../../application/dtos/request/send-sms-otp.dto";
import { COOKIE_NAMES } from "../../../../shared/constants/http";

export class SecurityController extends BaseController {
    constructor (
        private readonly _resetPasswordUseCase: IUseCase<ResetPasswordDto, void>,
        private readonly _sendSmsOtpUseCase: IUseCase<SendSmsOtpUseCaseInputDto, SendSmsOtpUseCaseOutputDto>,
        private readonly _updatePasswordUseCase: IUseCase<UpdatePasswordInputDto, void>,
        private readonly _deletePhoneUseCase: IUseCase<string, void>
    ) {super()}

    resetPassword = async (req:Request,res:Response) => {
        const registrationId = req.cookies.reset_password

        await this._resetPasswordUseCase.execute({registrationId,password:req.body.password})

        return this.sendSuccess(res,RESPONSE_MESSAGES.AUTH.PASSWORD_UPDATED)
    }


    updatePhone = async (req:Request,res:Response) => {
        const user = req.user!
        const path = req.query.path as string
        
        const response = await this._sendSmsOtpUseCase.execute({phone:req.body.phone,path,id:user.userId})
        
        res.cookie(COOKIE_NAMES.REGISTRATION_ID,response.registrationId,registrationCookie)
        
        return this.sendSuccess(res,RESPONSE_MESSAGES.AUTH.OTP_SENT_SUCCESSFULLY,{expiresIn: response.expiresIn}) 
    }

    updatePassword = async (req:Request,res:Response) => {
        await this._updatePasswordUseCase.execute({id:req.user?.userId as string,data:req.body})

        return this.sendSuccess(res,RESPONSE_MESSAGES.AUTH.UPDATED)
    }

    deletePhone = async (req:Request,res:Response) => {
        await this._deletePhoneUseCase.execute(req.user?.userId as string)

        return this.sendSuccess(res,RESPONSE_MESSAGES.AUTH.UPDATED)
    }
}