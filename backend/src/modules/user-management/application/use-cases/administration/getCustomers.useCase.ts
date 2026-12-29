import { User } from "../../../domain/entities/user.entity";
import { IUserRepository } from "../../../domain/repositories/IUserRepository"
import { getCustomersDto } from "../../dtos/request/customer/get-customers.dto";
import { IGetCustomersUseCase } from "../../interfaces/use-cases/customers/get-customers.interface";
import { USER_ROLES } from "../../../../../shared/constants/domain";




export default class GetCustomersUseCase implements IGetCustomersUseCase{
    constructor(
        private readonly _userRepository: IUserRepository
    ){}

    async execute (input:getCustomersDto):Promise<{users:User[],total:number,totalPages:number}>{
        const response = await this._userRepository.getUsersWithRole({
            role: USER_ROLES.CUSTOMER,
            ...input
        });

        const totalPages = Math.ceil(response.total / input.limit)
        return {
            users:response.users,
            total:response.total,
            totalPages
        }
    }
}