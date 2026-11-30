import { BaseRepository } from "../../../../shared/base/repository/baseRepository";
import { PlanBillingPeriod, PlanTargetRole, PlanTier, SubscriptionPlan } from "../entities/subscription-plan.entity";

export interface ISubscriptionPlanRepository extends BaseRepository<SubscriptionPlan | null> {
    findAllActive(targetRole?: PlanTargetRole): Promise<SubscriptionPlan[]>;
    findAll(targetRole?: PlanTargetRole): Promise<SubscriptionPlan[]>;
    findByTier(targetRole: PlanTargetRole, tier: PlanTier, billingPeriod?: PlanBillingPeriod): Promise<SubscriptionPlan | null>;
    updatePlan(id: string, data: { name?: string; price?: number; description?: string; isActive?: boolean }): Promise<SubscriptionPlan | null>;
    updatePlanFeature(planId: string, featureCode: string, value: string, limitValue?: number | null): Promise<void>;
    seedDefaultsIfEmpty(): Promise<void>;
}
