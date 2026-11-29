import { SubscriptionFeature } from "./subscription-feature.entity";

export class SubscriptionPlanFeature {
    constructor(
        public readonly id: string,
        public readonly plan_id: string,
        public readonly feature_id: string,
        public readonly value: string,
        public readonly limit_value: number | null,
        public readonly created_at: Date,
        public readonly updated_at: Date,
        public readonly feature?: SubscriptionFeature | null
    ) {}
}
