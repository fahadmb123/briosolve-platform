import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { Response,Request} from "express"
import { BaseController } from "../../../../shared/base/controller/baseController";
import { IUpdateUserStatusUseCase } from "../../application/interfaces/use-cases/users/update-user.interface";
import { UserMapper } from "../../application/mappers/user.mapper";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetProfileUseCaseOutputDto } from "../../application/dtos/response/user/get-profile.dto";
import { GetProfileUseCaseInputDto } from "../../application/dtos/request/user/get-profile.dto";

export class UserController extends BaseController{
    constructor (
        private readonly _updateUserUseCase: IUpdateUserStatusUseCase,
        private readonly _getProfileUseCase: IUseCase<GetProfileUseCaseInputDto, GetProfileUseCaseOutputDto>
    ) {super()}

    getProfile = async (req:Request,res:Response) => {
        const response = await this._getProfileUseCase.execute({id:req.user?.userId!,role:req.user?.role!})

        return this.sendSuccess(res,RESPONSE_MESSAGES.USER_MANAGEMENT.SUCCESS,{
            user: UserMapper.toDto(response.user),
            profile: response.profile ? response.profile : null
        }) 
    }
    
    updateUserStatus = async (req:Request,res:Response) => {
        await this._updateUserUseCase.execute({
            id: req.params.id as string,
            status: req.body.status,
            reason: req.body.reason,
            adminId: req.user?.userId
        })

        return this.sendSuccess(res,RESPONSE_MESSAGES.USER_MANAGEMENT.UPDATED)
    }
}