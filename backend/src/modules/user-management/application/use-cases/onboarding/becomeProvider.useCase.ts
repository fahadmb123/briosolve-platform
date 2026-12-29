import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { ICustomerRepository } from "../../../domain/repositories/ICustomerRespository";
import { IProviderRepository } from "../../../domain/repositories/IProviderRepository";
import { IProviderAvailabilityRepository } from "../../../domain/repositories/IProviderAvailabilityRepository";
import type { IPendingRegistrationStore } from "../../../../../shared/interfaces/IPendingRegistration-store";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { BecomeProviderInput } from "../../dtos/request/onboading/become-provider.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class BecomeProviderUseCase implements IUseCase<BecomeProviderInput,void>{
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _customerRepository: ICustomerRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _providerAvailabilityRepository: IProviderAvailabilityRepository,
        private readonly _pendingRegistrationStore: IPendingRegistrationStore
    ) {}

    async execute(input: BecomeProviderInput): Promise<void> {
        const session = await this._pendingRegistrationStore.get(input.registrationId);
        if (!session || session.for !== APPLICATION_CONSTANTS.USER_MANAGEMENT.BECOME_PROVIDER || !(session as { isVerified?: boolean }).isVerified) {
            throw new ApplicationError(ERROR_CODES.UNAUTHORIZED, ERROR_MESSAGES.USER_MANAGEMENT.PLEASE_VERIFY_YOUR_EMAIL_BEFORE_PROCEEDING, ERROR_KINDS.AUTHENTICATION);
        }
        const userId = (session as { userId: string }).userId;
        const user = await this._userRepository.findById(userId);
        if (!user) throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.USER_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        if (user.role !== USER_ROLES.CUSTOMER) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.USER_MANAGEMENT.ONLY_CUSTOMERS_CAN_BECOME_PROVIDERS, ERROR_KINDS.CONFLICT);
        }
        await this._customerRepository.deleteByUserId(userId);
        await this._userRepository.update(userId, { role: USER_ROLES.PROVIDER });
        const providerProfile = await this._providerRepository.createProviderProfile({
            userId,
            businessName: input.businessName,
            experience: input.experience,
            bio: input.bio,
            services: input.services
        });
        const availabilitySlots = [
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.MONDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.TUESDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.WEDNESDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.THURSDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.FRIDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 },
            { day_of_week: APPLICATION_CONSTANTS.USER_MANAGEMENT.SATURDAY, start_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_09_00, end_time: APPLICATION_CONSTANTS.USER_MANAGEMENT.STR_17_00 }
        ];
        await this._providerAvailabilityRepository.setAvailability(providerProfile.id, availabilitySlots);
        await this._pendingRegistrationStore.delete(input.registrationId);
    }
}
