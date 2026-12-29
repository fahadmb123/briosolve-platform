import { ApplicationError } from "../../../../../shared/errors/applicationError"
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserRepository } from "../../../domain/repositories/user.repository";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";





export class DeletePhoneUseCase implements IUseCase<string,void>{
    constructor (
        private readonly _userRepository: IUserRepository
    ){}
    async execute(id:string):Promise<void>{
        const user = await this._userRepository.findById(id)

        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND,ERROR_MESSAGES.AUTH.USER_NOT_FOUND_2,ERROR_KINDS.NOT_FOUND)
            
        await this._userRepository.update(id, {phone:null})

        return
    }
}