import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IProviderRepository } from "../../../domain/repositories/IProviderRepository";
import { IProviderAvailabilityRepository } from "../../../domain/repositories/IProviderAvailabilityRepository";
import { CreateAvailabilityOverrideInputDto } from "../../dtos/request/provider/create-availability-override.dto";
import { ProviderAvailabilityOverrideResponseDto } from "../../dtos/response/provider/provider-availability-override.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export default class CreateProviderAvailabilityOverrideUseCase implements IUseCase<CreateAvailabilityOverrideInputDto, ProviderAvailabilityOverrideResponseDto> {
    constructor(
        private readonly _providerRepository: IProviderRepository,
        private readonly _availabilityRepository: IProviderAvailabilityRepository
    ) {}

    async execute(input: CreateAvailabilityOverrideInputDto): Promise<ProviderAvailabilityOverrideResponseDto> {
        const profile = await this._providerRepository.findById(input.userId);
        if (!profile) {
            throw new ApplicationError(ERROR_CODES.PROVIDER_NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const targetDate = new Date(input.override_date);
        const targetIsoDate = targetDate.toISOString().split(APPLICATION_CONSTANTS.USER_MANAGEMENT.T)[0];
        const existingOverrides = await this._availabilityRepository.findOverridesByProviderId(profile.id);
        const isDuplicate = existingOverrides.some((o) => o.override_date.toISOString().split(APPLICATION_CONSTANTS.USER_MANAGEMENT.T)[0] === targetIsoDate);
        if (isDuplicate) {
            throw new ApplicationError(ERROR_CODES.OVERRIDE_ALREADY_EXISTS, ERROR_MESSAGES.USER_MANAGEMENT.AN_OVERRIDE_ALREADY_EXISTS_FOR_THIS_DATE, ERROR_KINDS.CONFLICT);
        }

        if (input.type === APPLICATION_CONSTANTS.USER_MANAGEMENT.CUSTOM_HOURS) {
            if (!input.start_time || !input.end_time) {
                throw new ApplicationError(ERROR_CODES.INVALID_HOURS, ERROR_MESSAGES.USER_MANAGEMENT.START_TIME_AND_END_TIME_ARE_REQUIRED_FOR_CUSTOM_, ERROR_KINDS.VALIDATION);
            }
            if (input.start_time >= input.end_time) {
                throw new ApplicationError(ERROR_CODES.INVALID_HOURS, ERROR_MESSAGES.USER_MANAGEMENT.END_TIME_MUST_BE_AFTER_START_TIME, ERROR_KINDS.VALIDATION);
            }
        }

        return await this._availabilityRepository.createOverride(profile.id, {
            override_date: targetDate,
            type: input.type,
            start_time: input.type === APPLICATION_CONSTANTS.USER_MANAGEMENT.CUSTOM_HOURS ? input.start_time : null,
            end_time: input.type === APPLICATION_CONSTANTS.USER_MANAGEMENT.CUSTOM_HOURS ? input.end_time : null,
            reason: input.reason
        });
    }
}
