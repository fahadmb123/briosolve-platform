import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserRepository } from "../../../domain/repositories/IUserRepository";
import { ICustomerRepository } from "../../../domain/repositories/ICustomerRespository";
import { GetNearbyProvidersDto } from "../../dtos/request/customer/get-nearby-providers.dto";
import { GetNearbyProvidersOutputDto } from "../../dtos/response/customer/get-nearby-providers-output.dto";
import { User } from "../../../domain/entities/user.entity";
import { Address } from "../../../domain/entities/address.entity";
import { UserMapper } from "../../mappers/user.mapper";
import { UserResponseDto } from "../../dtos/response/user/user-dto";
import { CalculateDistance } from "../../../../../shared/utils/calculate-distance";
import { IProviderServiceRepository } from "../../../../service-catalog/domain/repositories/IProviderServiceRepository";
import { batchCheckVerifiedProStatus } from "../../../../subscription/infrastructure/services/verifiedPro.service";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";



export class GetNearbyProvidersUseCase implements IUseCase<GetNearbyProvidersDto, GetNearbyProvidersOutputDto> {
    constructor(
        private readonly _userRepository: IUserRepository,
        private readonly _customerRepository: ICustomerRepository,
         private readonly _providerServiceRepository : IProviderServiceRepository
    ) {}

    async execute(input: GetNearbyProvidersDto): Promise<GetNearbyProvidersOutputDto> {
        const customer = await this._userRepository.findById(input.userId);
        if (!customer) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.USER_MANAGEMENT.CUSTOMER_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const customerRadius = input.radius ??  20;

        const customerAddress = customer.current_address_id as Address | null;
        if (!customerAddress || customerAddress.latitude == null || customerAddress.longitude == null) {
            return {
                users: [],
                total: 0,
                totalPages: 0,
                customerRadius,
                hasCustomerLocation: false
            };
        }

        const customerLat = Number(customerAddress.latitude);
        const customerLng = Number(customerAddress.longitude);

        const providers = await this._userRepository.getActiveProviders();

        const searchLower = input.search?.trim().toLowerCase();

        const matched: { provider: User; distance: number }[] = [];

        for (const provider of providers) {
            if (provider.id === customer.id) continue;
            if (provider.status !== APPLICATION_CONSTANTS.USER_MANAGEMENT.ACTIVE) continue;
            if (provider.provider_profile?.kyc_status !== APPLICATION_CONSTANTS.USER_MANAGEMENT.APPROVED) continue
            if (!provider.email_verified || !provider.phone_verified) continue

            const providerServices = await this._providerServiceRepository.getProviderServices(provider.provider_profile.id)

            if (!provider.current_address_id || providerServices.length === 0) continue

            const providerAddress = provider.current_address_id as Address | null;
            if (!providerAddress || providerAddress.latitude == null || providerAddress.longitude == null) {
                continue;
            }

            const providerLat = Number(providerAddress.latitude);
            const providerLng = Number(providerAddress.longitude);

            const distance = CalculateDistance(customerLat, customerLng, providerLat, providerLng);
            const providerRadius = provider.provider_profile?.service_radius_km ?? 20;

            if (customerRadius >= 20000 || (distance <= providerRadius && distance <= customerRadius)) {
                if (searchLower) {
                    const nameMatch = provider.name.toLowerCase().includes(searchLower);
                    const businessMatch = provider.provider_profile?.business_name?.toLowerCase().includes(searchLower);
                    const bioMatch = provider.provider_profile?.bio?.toLowerCase().includes(searchLower);
                    if (!nameMatch && !businessMatch && !bioMatch) {
                        continue;
                    }
                }

                matched.push({ provider, distance });
            }
        }

        matched.sort((a, b) => a.distance - b.distance);

        const page = input.page && input.page > 0 ? input.page : 1;
        const limit = input.limit && input.limit > 0 ? input.limit : 12;
        const total = matched.length;
        const totalPages = Math.ceil(total / limit);
        const paginated = matched.slice((page - 1) * limit, page * limit);

        const verifiedMap = await batchCheckVerifiedProStatus(paginated.map((item) => item.provider.id));

        const users: UserResponseDto[] = paginated.map(item => ({
            ...UserMapper.toDto(item.provider),
            distance: item.distance,
            isVerifiedPro: verifiedMap.get(item.provider.id) ?? false
        }));

        return {
            users,
            total,
            totalPages,
            customerRadius,
            hasCustomerLocation: true
        };
    }
}
