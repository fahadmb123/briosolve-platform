import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IProviderRepository } from "../../../domain/repositories/IProviderRepository";
import { IProviderAvailabilityRepository } from "../../../domain/repositories/IProviderAvailabilityRepository";
import { SetProviderAvailabilityInputDto } from "../../dtos/request/provider/set-provider-availability.dto";
import { ProviderAvailabilityResponseDto } from "../../dtos/response/provider/provider-availability.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export default class SetProviderAvailabilityUseCase implements IUseCase<SetProviderAvailabilityInputDto, ProviderAvailabilityResponseDto[]> {
    constructor(
        private readonly _providerRepository: IProviderRepository,
        private readonly _availabilityRepository: IProviderAvailabilityRepository
    ) {}

    async execute(input: SetProviderAvailabilityInputDto): Promise<ProviderAvailabilityResponseDto[]> {
        const profile = await this._providerRepository.findById(input.userId);
        if (!profile) {
            throw new ApplicationError(ERROR_CODES.PROVIDER_NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        return await this._availabilityRepository.setAvailability(profile.id, input.slots);
    }
}
