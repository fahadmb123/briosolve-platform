import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IProviderRepository } from "../../../domain/repositories/IProviderRepository";
import { IProviderAvailabilityRepository } from "../../../domain/repositories/IProviderAvailabilityRepository";
import { UserMapper } from "../../mappers/user.mapper";
import { UserResponseDto } from "../../dtos/response/user/user-dto";
import { CompleteProviderRegistrationInput } from "../../dtos/request/provider/complete-provider-registration.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export default class RegisterProviderUseCase implements IUseCase<CompleteProviderRegistrationInput, UserResponseDto> {
    constructor(
        private readonly _providerRepository: IProviderRepository,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore,
        private readonly _providerAvailabilityRepository: IProviderAvailabilityRepository
    ) {}

    async execute(input: CompleteProviderRegistrationInput): Promise<UserResponseDto> {
        const pendingData = await this._pendingRegistrationStore.get(input.registrationId);
        
        if (!pendingData)  throw new ApplicationError(ERROR_CODES.REGISTRATION_EXPIRED, ERROR_MESSAGES.USER_MANAGEMENT.REGISTRATION_SESSION_EXPIRED, ERROR_KINDS.AUTHENTICATION)

        if (pendingData.for !== APPLICATION_CONSTANTS.USER_MANAGEMENT.CREATE_PROVIDER) throw new ApplicationError(ERROR_CODES.INVALID_REGISTRATION, ERROR_MESSAGES.USER_MANAGEMENT.INVALID_REGISTRATION_TYPE, ERROR_KINDS.AUTHENTICATION)

        const user = await this._providerRepository.createProvider({
            name: pendingData.name,
            email: pendingData.email,
            password: pendingData.passwordHash!,
            businessName: pendingData.businessName!,
            experience: input.experience,
            bio: input.bio,
            services: input.services
        })

        const availabilitySlots = [
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.MONDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.TUESDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.WEDNESDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.THURSDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.FRIDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.SATURDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 }
        ];

        const profile = await this._providerRepository.findById(user.id)
        
        if (profile) await this._providerAvailabilityRepository.setAvailability(profile.id, availabilitySlots)

        await this._pendingRegistrationStore.delete(input.registrationId);

        return UserMapper.toDto(user)
    }
}
