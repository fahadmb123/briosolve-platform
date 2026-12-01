import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserSubscriptionRepository } from "../../../domain/repositories/IUserSubscriptionRepository";
import { ISubscriptionPlanRepository } from "../../../domain/repositories/ISubscriptionPlanRepository";
import { IAiUsageRepository } from "../../../domain/repositories/IAiUsageRepository";
import { PlanTargetRole } from "../../../domain/entities/subscription-feature.entity";
import { MySubscriptionResponseDto } from "../../dtos/response/my-subscription-response.dto";
import { SubscriptionMapper } from "../../mappers/subscription.mapper";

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
            throw new ApplicationError("BAD_REQUEST", "User ID is required", "VALIDATION");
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
            (sub.status === "ACTIVE" || sub.status === "TRIALING") &&
            periodEnd &&
            periodEnd > now
        );

        if (sub && (sub.status === "ACTIVE" || sub.status === "TRIALING") && periodEnd && periodEnd <= now) {
            await this._subscriptionRepository.update(sub.id, {
                status: "EXPIRED"
            });
        }

        if (hasValidSubscription && sub) {
            const plan = sub.plan || (await this._planRepository.findById(sub.plan_id));
            if (plan) {
                return SubscriptionMapper.toMySubscriptionDto(plan, sub, tokensUsed);
            }
        }

        const targetRole: PlanTargetRole = input.userRole === "PROVIDER" ? "PROVIDER" : "CUSTOMER";
        const freePlan = await this._planRepository.findByTier(targetRole, "FREE");

        if (freePlan) {
            return SubscriptionMapper.toMySubscriptionDto(freePlan, sub, tokensUsed);
        }

        const allPlans = await this._planRepository.findAllActive(targetRole);
        const fallbackPlan = allPlans.find((p) => p.tier === "FREE") || allPlans[0];

        if (!fallbackPlan) {
            throw new ApplicationError("NOT_FOUND", "No default subscription plan found", "NOT_FOUND");
        }

        return SubscriptionMapper.toMySubscriptionDto(fallbackPlan, sub, tokensUsed);
    }
}
