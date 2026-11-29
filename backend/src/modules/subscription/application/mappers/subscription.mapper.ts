import { SubscriptionPlan, PlanTier, PlanBillingPeriod } from "../../domain/entities/subscription-plan.entity";
import { SubscriptionFeature, FeatureValueType, PlanTargetRole } from "../../domain/entities/subscription-feature.entity";
import { SubscriptionPlanFeature } from "../../domain/entities/subscription-plan-feature.entity";
import { UserSubscription, SubscriptionStatus } from "../../domain/entities/user-subscription.entity";
import { AiUsageRecord } from "../../domain/entities/ai-usage-record.entity";

export class SubscriptionMapper {
    static parseDate(val: unknown): Date {
        if (!val) return new Date();
        if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
            const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
            return new Date(Number(epoch));
        }
        return new Date(val as string | number | Date);
    }

    static toFeatureDomain(record: any): SubscriptionFeature {
        return new SubscriptionFeature(
            record.id,
            record.code,
            record.name,
            record.description ?? null,
            record.target_role as PlanTargetRole | null,
            record.value_type as FeatureValueType,
            Boolean(record.is_active),
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at)
        );
    }

    static toPlanFeatureDomain(record: any, feature?: SubscriptionFeature | null): SubscriptionPlanFeature {
        return new SubscriptionPlanFeature(
            record.id,
            record.plan_id,
            record.feature_id,
            String(record.value ?? ""),
            record.limit_value != null ? Number(record.limit_value) : null,
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at),
            feature
        );
    }

    static toPlanDomain(record: any, features: SubscriptionPlanFeature[] = []): SubscriptionPlan {
        return new SubscriptionPlan(
            record.id,
            record.name,
            record.description ?? null,
            record.target_role as PlanTargetRole,
            record.tier as PlanTier,
            record.billing_period as PlanBillingPeriod,
            Number(record.price ?? 0),
            record.currency ?? "INR",
            Boolean(record.is_active),
            Boolean(record.is_popular),
            Number(record.trial_days ?? 0),
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at),
            features
        );
    }

    static toUserSubscriptionDomain(record: any, plan?: SubscriptionPlan | null): UserSubscription {
        return new UserSubscription(
            record.id,
            record.user_id,
            record.plan_id,
            record.status as SubscriptionStatus,
            this.parseDate(record.current_period_start),
            this.parseDate(record.current_period_end),
            Boolean(record.cancel_at_period_end),
            record.canceled_at ? this.parseDate(record.canceled_at) : null,
            record.trial_start ? this.parseDate(record.trial_start) : null,
            record.trial_end ? this.parseDate(record.trial_end) : null,
            record.gateway_subscription_id ?? null,
            record.gateway_customer_id ?? null,
            record.metadata ? (typeof record.metadata === "string" ? JSON.parse(record.metadata) : record.metadata) : null,
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at),
            plan
        );
    }

    static toAiUsageDomain(record: any): AiUsageRecord {
        return new AiUsageRecord(
            record.id,
            record.user_id,
            record.subscription_id ?? null,
            record.feature_code ?? "ai_assistant_access",
            Number(record.tokens_used ?? 0),
            Number(record.requests_count ?? 1),
            this.parseDate(record.period_start),
            this.parseDate(record.period_end),
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at)
        );
    }
}
