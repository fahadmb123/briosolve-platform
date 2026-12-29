import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ICustomerRepository } from "../../../domain/repositories/ICustomerRespository";
import { IProviderRepository } from "../../../domain/repositories/IProviderRepository";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { GetProfileUseCaseInputDto } from "../../dtos/request/user/get-profile.dto";
import { GetProfileUseCaseOutputDto } from "../../dtos/response/user/get-profile.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export default class GetProfileUseCase implements IUseCase<GetProfileUseCaseInputDto, GetProfileUseCaseOutputDto> {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _customerRepository: ICustomerRepository,
        private readonly _providerRepository: IProviderRepository
    ) {}

    async execute(input: GetProfileUseCaseInputDto): Promise<GetProfileUseCaseOutputDto> {
        const user = await this._userRepository.findById(input.id);

        if (!user) throw new ApplicationError(ERROR_CODES.USER_NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.USER_NOT_FOUND, ERROR_KINDS.NOT_FOUND);

        let profile = null;

        if (input.role === USER_ROLES.CUSTOMER) {
            profile = await this._customerRepository.findById(user.id);
        } else if (input.role === USER_ROLES.PROVIDER) {
            profile = await this._providerRepository.findById(user.id);
        }

        return { user, profile };
    }
}