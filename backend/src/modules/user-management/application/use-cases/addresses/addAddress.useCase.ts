import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IAddressRepository } from "../../../domain/repositories/IAddressRepository";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { AddAddressInputUseCaseDto } from "../../dtos/request/address/add-address.dto";
import { AddressResponseDto } from "../../dtos/response/address/address.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";


export class AddAddressUseCase implements IUseCase<AddAddressInputUseCaseDto,AddressResponseDto>{
    constructor(
        private readonly _addressRepository: IAddressRepository,
        private readonly _userRepository: IUserRepository
    ){}
    async execute(data: AddAddressInputUseCaseDto): Promise<AddressResponseDto> {
        const user = await this._userRepository.findById(data.id)

        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND,ERROR_MESSAGES.USER_MANAGEMENT.USER_NOT_FOUND,ERROR_KINDS.NOT_FOUND)
       
        const address = await this._addressRepository.addAddress(data.id,data.input)

        if (!address) throw new ApplicationError(ERROR_CODES.FAILED,ERROR_MESSAGES.USER_MANAGEMENT.FAILED_TO_ADD_ADDRESS,ERROR_KINDS.INTERNAL)

        if (!user.current_address_id) await this._userRepository.update(data.id, { current_address_id: address.id })

        return address
    }
}