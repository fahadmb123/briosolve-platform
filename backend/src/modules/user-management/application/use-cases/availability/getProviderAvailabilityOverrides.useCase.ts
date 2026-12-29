import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IProviderRepository } from "../../../domain/repositories/IProviderRepository";
import { IProviderAvailabilityRepository } from "../../../domain/repositories/IProviderAvailabilityRepository";
import { GetAvailabilityOverridesInputDto } from "../../dtos/request/provider/get-availability-override.dto";
import { ProviderAvailabilityOverrideResponseDto } from "../../dtos/response/provider/provider-availability-override.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export default class GetProviderAvailabilityOverridesUseCase implements IUseCase<GetAvailabilityOverridesInputDto, ProviderAvailabilityOverrideResponseDto[]> {
    constructor(
        private readonly _providerRepository: IProviderRepository,
        private readonly _availabilityRepository: IProviderAvailabilityRepository
    ) {}

    async execute(input: GetAvailabilityOverridesInputDto): Promise<ProviderAvailabilityOverrideResponseDto[]> {
        const profile = await this._providerRepository.findById(input.userId);
        if (!profile) {
            throw new ApplicationError(ERROR_CODES.PROVIDER_NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        return await this._availabilityRepository.findOverridesByProviderId(profile.id);
    }
}
