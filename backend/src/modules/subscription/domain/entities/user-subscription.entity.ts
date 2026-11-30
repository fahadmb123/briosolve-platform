import { SubscriptionPlan } from "./subscription-plan.entity";

export type SubscriptionStatus = "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED" | "EXPIRED";

export class UserSubscription {
    constructor(
        public readonly id: string,
        public readonly user_id: string,
        public readonly plan_id: string,
        public readonly status: SubscriptionStatus,
        public readonly current_period_start: Date,
        public readonly current_period_end: Date,
        public readonly cancel_at_period_end: boolean,
        public readonly canceled_at: Date | null,
        public readonly trial_start: Date | null,
        public readonly trial_end: Date | null,
        public readonly gateway_subscription_id: string | null,
        public readonly gateway_customer_id: string | null,
        public readonly metadata: Record<string, unknown> | null,
        public readonly created_at: Date,
        public readonly updated_at: Date,
        public readonly plan?: SubscriptionPlan | null
    ) {}
}
