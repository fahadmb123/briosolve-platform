import type { PlanTargetRole } from "./subscription-feature.entity";
import { SubscriptionPlanFeature } from "./subscription-plan-feature.entity";

export type { PlanTargetRole } from "./subscription-feature.entity";
export type PlanTier = "FREE" | "PLUS" | "PRO" | "PREMIUM";
export type PlanBillingPeriod = "MONTHLY" | "YEARLY";

export class SubscriptionPlan {
    constructor(
        public readonly id: string,
        public readonly name: string,
        public readonly description: string | null,
        public readonly target_role: PlanTargetRole,
        public readonly tier: PlanTier,
        public readonly billing_period: PlanBillingPeriod,
        public readonly price: number,
        public readonly currency: string,
        public readonly is_active: boolean,
        public readonly is_popular: boolean,
        public readonly trial_days: number,
        public readonly created_at: Date,
        public readonly updated_at: Date,
        public readonly features: SubscriptionPlanFeature[] = []
    ) {}
}
