import { Address } from "../../../domain/entities/address.entity";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IAddressRepository } from "../../../domain/repositories/IAddressRepository"
import { ApplicationError } from "../../../../../shared/errors/applicationError"
import { GetAddressesOutputDto } from "../../dtos/response/address/get-addresses.dto";
import { GetAddressesInputDto } from "../../dtos/request/address/get-addresses.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";


export class GetAddressesUseCase implements IUseCase<GetAddressesInputDto,GetAddressesOutputDto>{
    constructor(
        private readonly _addressRepository: IAddressRepository,
    ){}
    async execute(data:GetAddressesInputDto): Promise<GetAddressesOutputDto> {
        const response = await this._addressRepository.getAddresses(data)

        if (!response) throw new ApplicationError(ERROR_CODES.FAILED,ERROR_MESSAGES.USER_MANAGEMENT.FAILED_TO_GET_ADDRESSES,ERROR_KINDS.INTERNAL)

        const totalPages = Math.ceil(response.total / data.limit)
        return {
            addresses: response.addresses,
            total: response.total,
            totalPages
        }
    }
}