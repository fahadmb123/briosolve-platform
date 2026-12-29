import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { Address } from "../../../domain/entities/address.entity";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IAddressRepository } from "../../../domain/repositories/IAddressRepository";
import { EditAddressInputUseCaseDto } from "../../dtos/request/address/edit-address.dto";
import { AddressResponseDto } from "../../dtos/response/address/address.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";



export class EditAddressUseCase implements IUseCase<EditAddressInputUseCaseDto,AddressResponseDto>{
    constructor(
        private readonly _addressRepository: IAddressRepository
    ){}
    async execute(data: EditAddressInputUseCaseDto): Promise<AddressResponseDto> {
        const address = await this._addressRepository.update(data.id, data.input)

        if (!address) throw new ApplicationError(ERROR_CODES.FAILED,ERROR_MESSAGES.USER_MANAGEMENT.FAILED_TO_UPDATE,ERROR_KINDS.INTERNAL)

        return address
    }
}