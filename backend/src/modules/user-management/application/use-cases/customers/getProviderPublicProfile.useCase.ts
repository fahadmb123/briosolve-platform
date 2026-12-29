import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { IProviderRepository } from "../../../domain/repositories/IProviderRepository";
import { IProviderServiceRepository } from "../../../../service-catalog/domain/repositories/IProviderServiceRepository";
import { IProviderAvailabilityRepository } from "../../../domain/repositories/IProviderAvailabilityRepository";
import { CalculateDistance } from "../../../../../shared/utils/calculate-distance";
import { Address } from "../../../domain/entities/address.entity";
import { UserMapper } from "../../mappers/user.mapper";
import { isProviderVerifiedPro } from "../../../../subscription/infrastructure/services/verifiedPro.service";
import { GetProviderPublicProfileDto } from "../../dtos/request/customer/get-provider-public-profile.dto";
import { GetProviderPublicProfileOutputDto } from "../../dtos/response/customer/get-provider-public-profile-output.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class GetProviderPublicProfileUseCase implements IUseCase<GetProviderPublicProfileDto, GetProviderPublicProfileOutputDto> {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _providerServiceRepository: IProviderServiceRepository,
        private readonly _providerAvailabilityRepository: IProviderAvailabilityRepository
    ) {}

    async execute(input: GetProviderPublicProfileDto): Promise<GetProviderPublicProfileOutputDto> {
        let user = await this._userRepository.findById(input.providerId);
        let profile = null;
        if (!user) {
            profile = await this._providerRepository.findById(input.providerId);
            if (profile?.user_id) {
                user = await this._userRepository.findById(profile.user_id);
            }
        }
        if (!user || user.role !== USER_ROLES.PROVIDER) {
            throw new ApplicationError(ERROR_CODES.PROVIDER_NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.PROVIDER_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (!profile) {
            profile = await this._providerRepository.findById(user.id);
        }
        if (!profile) {
            throw new ApplicationError(ERROR_CODES.PROFILE_NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const [servicesList, availabilityList] = await Promise.all([
            this._providerServiceRepository.getProviderServices(profile.id),
            this._providerAvailabilityRepository.findByProviderId(profile.id)
        ]);

        let calculatedDistance: number | null = null;
        if (input.customerId) {
            const customer = await this._userRepository.findById(input.customerId);
            const customerAddress = customer?.current_address_id as Address | null;
            const providerAddress = user.current_address_id as Address | null;

            if (
                customerAddress?.latitude != null &&
                customerAddress?.longitude != null &&
                providerAddress?.latitude != null &&
                providerAddress?.longitude != null
            ) {
                calculatedDistance = CalculateDistance(
                    Number(customerAddress.latitude),
                    Number(customerAddress.longitude),
                    Number(providerAddress.latitude),
                    Number(providerAddress.longitude)
                );
            }
        }

        const weekdayOrder = [APPLICATION_CONSTANTS.USER_MANAGEMENT.MONDAY, APPLICATION_CONSTANTS.USER_MANAGEMENT.TUESDAY, APPLICATION_CONSTANTS.USER_MANAGEMENT.WEDNESDAY, APPLICATION_CONSTANTS.USER_MANAGEMENT.THURSDAY, APPLICATION_CONSTANTS.USER_MANAGEMENT.FRIDAY, APPLICATION_CONSTANTS.USER_MANAGEMENT.SATURDAY, APPLICATION_CONSTANTS.USER_MANAGEMENT.SUNDAY];
        const sortedAvailability = [...availabilityList].sort((a, b) => {
            return weekdayOrder.indexOf(a.day_of_week) - weekdayOrder.indexOf(b.day_of_week);
        });

        const userDto = UserMapper.toDto(user);
        const isVerified = await isProviderVerifiedPro(user.id);

        return {
            ...userDto,
            provider_profile: profile || userDto.provider_profile,
            distance: calculatedDistance,
            services: servicesList,
            availability: sortedAvailability,
            isVerifiedPro: isVerified
        };
    }
}
