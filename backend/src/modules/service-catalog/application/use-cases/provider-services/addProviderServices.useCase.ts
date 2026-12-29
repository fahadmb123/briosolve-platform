import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IProviderServiceRepository } from "../../../domain/repositories/IProviderServiceRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { IUserSubscriptionRepository } from "../../../../subscription/domain/repositories/IUserSubscriptionRepository";
import { ISubscriptionPlanRepository } from "../../../../subscription/domain/repositories/ISubscriptionPlanRepository";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { AddProviderServicesInputDto } from "../../dtos/provider/request/add-provider-service.dto";
import { ProviderServiceResponseDto } from "../../dtos/provider/response/provider-service.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class AddProviderServicesUseCase implements IUseCase<AddProviderServicesInputDto, ProviderServiceResponseDto[]> {
    constructor(
        private readonly _providerServiceRepository: IProviderServiceRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _subscriptionRepository?: IUserSubscriptionRepository,
        private readonly _planRepository?: ISubscriptionPlanRepository
    ){}

    async execute(input: AddProviderServicesInputDto): Promise<ProviderServiceResponseDto[]> {
        const profile = await this._providerRepository.findById(input.userId);
        if (!profile) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SERVICE_CATALOG.PROVIDER_PROFILE_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (this._subscriptionRepository && this._planRepository) {
            const currentServices = await this._providerServiceRepository.getProviderServices(profile.id);
            const currentCount = currentServices.length;
            const newCount = (input.serviceIds || []).length;
            const totalCount = currentCount + newCount;

            let allowedLimit = 3;
            const sub = await this._subscriptionRepository.findByUserId(input.userId);
            const now = new Date();
            const isActive = Boolean(
                sub &&
                (sub.status === APPLICATION_CONSTANTS.SERVICE_CATALOG.ACTIVE || sub.status === APPLICATION_CONSTANTS.SERVICE_CATALOG.TRIALING) &&
                new Date(sub.current_period_end) > now
            );

            if (isActive && sub) {
                const plan = sub.plan || (await this._planRepository.findById(sub.plan_id));
                const feat = plan?.features.find((f) => f.feature?.code === APPLICATION_CONSTANTS.SERVICE_CATALOG.PROVIDER_SERVICES_LIMIT);
                if (feat) {
                    allowedLimit = feat.limit_value ?? (feat.value ? Number(feat.value) : 3);
                }
            } else {
                const freePlan = await this._planRepository.findByTier(USER_ROLES.PROVIDER, APPLICATION_CONSTANTS.SERVICE_CATALOG.FREE);
                const feat = freePlan?.features.find((f) => f.feature?.code === APPLICATION_CONSTANTS.SERVICE_CATALOG.PROVIDER_SERVICES_LIMIT);
                if (feat) {
                    allowedLimit = feat.limit_value ?? (feat.value ? Number(feat.value) : 3);
                }
            }

            if (allowedLimit !== -1 && totalCount > allowedLimit) {
                throw new ApplicationError(
                    ERROR_CODES.SUBSCRIPTION_LIMIT_EXCEEDED,
                    `Your current plan allows listing up to ${allowedLimit} services. You already have ${currentCount} active. Please upgrade your subscription to add more services.`,
                    ERROR_KINDS.AUTHORIZATION
                );
            }
        }

        return await this._providerServiceRepository.addProviderServices(profile.id, input.serviceIds);
    }
}
