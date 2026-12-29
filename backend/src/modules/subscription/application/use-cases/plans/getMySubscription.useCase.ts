import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserSubscriptionRepository } from "../../../domain/repositories/IUserSubscriptionRepository";
import { ISubscriptionPlanRepository } from "../../../domain/repositories/ISubscriptionPlanRepository";
import { IAiUsageRepository } from "../../../domain/repositories/IAiUsageRepository";
import { PlanTargetRole } from "../../../domain/entities/subscription-feature.entity";
import { MySubscriptionResponseDto } from "../../dtos/response/my-subscription-response.dto";
import { SubscriptionMapper } from "../../mappers/subscription.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export interface GetMySubscriptionInputDto {
    userId: string;
    userRole: string;
}

export class GetMySubscriptionUseCase implements IUseCase<GetMySubscriptionInputDto, MySubscriptionResponseDto> {
    constructor(
        private readonly _subscriptionRepository: IUserSubscriptionRepository,
        private readonly _planRepository: ISubscriptionPlanRepository,
        private readonly _aiUsageRepository?: IAiUsageRepository
    ) {}

    async execute(input: GetMySubscriptionInputDto): Promise<MySubscriptionResponseDto> {
        if (!input.userId) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.SUBSCRIPTION.USER_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        }

        const sub = await this._subscriptionRepository.findByUserId(input.userId);
        const usageRecord = this._aiUsageRepository
            ? await this._aiUsageRepository.getUsageRecord(input.userId, sub?.id ?? null)
            : null;
        const tokensUsed = usageRecord?.tokens_used ?? 0;

        const now = new Date();
        const periodEnd = sub ? SubscriptionMapper.parseDate(sub.current_period_end) : null;
        const hasValidSubscription = Boolean(
            sub &&
            (sub.status === APPLICATION_CONSTANTS.SUBSCRIPTION.ACTIVE || sub.status === APPLICATION_CONSTANTS.SUBSCRIPTION.TRIALING) &&
            periodEnd &&
            periodEnd > now
        );

        if (sub && (sub.status === APPLICATION_CONSTANTS.SUBSCRIPTION.ACTIVE || sub.status === APPLICATION_CONSTANTS.SUBSCRIPTION.TRIALING) && periodEnd && periodEnd <= now) {
            await this._subscriptionRepository.update(sub.id, {
                status: APPLICATION_CONSTANTS.SUBSCRIPTION.EXPIRED
            });
        }

        if (hasValidSubscription && sub) {
            const plan = sub.plan || (await this._planRepository.findById(sub.plan_id));
            if (plan) {
                return SubscriptionMapper.toMySubscriptionDto(plan, sub, tokensUsed);
            }
        }

        const targetRole: PlanTargetRole = input.userRole === USER_ROLES.PROVIDER ? USER_ROLES.PROVIDER : USER_ROLES.CUSTOMER;
        const freePlan = await this._planRepository.findByTier(targetRole, APPLICATION_CONSTANTS.SUBSCRIPTION.FREE);

        if (freePlan) {
            return SubscriptionMapper.toMySubscriptionDto(freePlan, sub, tokensUsed);
        }

        const allPlans = await this._planRepository.findAllActive(targetRole);
        const fallbackPlan = allPlans.find((p) => p.tier === APPLICATION_CONSTANTS.SUBSCRIPTION.FREE) || allPlans[0];

        if (!fallbackPlan) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SUBSCRIPTION.NO_DEFAULT_SUBSCRIPTION_PLAN_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        return SubscriptionMapper.toMySubscriptionDto(fallbackPlan, sub, tokensUsed);
    }
}
