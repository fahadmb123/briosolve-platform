export type FeatureValueType = "BOOLEAN" | "NUMERIC" | "TEXT";
export type PlanTargetRole = "CUSTOMER" | "PROVIDER";

export class SubscriptionFeature {
    constructor(
        public readonly id: string,
        public readonly code: string,
        public readonly name: string,
        public readonly description: string | null,
        public readonly target_role: PlanTargetRole | null,
        public readonly value_type: FeatureValueType,
        public readonly is_active: boolean,
        public readonly created_at: Date,
        public readonly updated_at: Date
    ) {}
}
