import { PlanBillingPeriod, PlanTargetRole, PlanTier, SubscriptionPlan } from "../entities/subscription-plan.entity";

export interface ISubscriptionPlanRepository {
    findAllActive(targetRole?: PlanTargetRole): Promise<SubscriptionPlan[]>;
    findById(id: string): Promise<SubscriptionPlan | null>;
    findByTier(targetRole: PlanTargetRole, tier: PlanTier, billingPeriod?: PlanBillingPeriod): Promise<SubscriptionPlan | null>;
}
