import { randomUUID } from "crypto";
import { Temporal } from "@js-temporal/polyfill";
import { SubscriptionPlan, PlanTier, PlanBillingPeriod } from "../../domain/entities/subscription-plan.entity";
import { SubscriptionFeature, FeatureValueType, PlanTargetRole } from "../../domain/entities/subscription-feature.entity";
import { SubscriptionPlanFeature } from "../../domain/entities/subscription-plan-feature.entity";
import { UserSubscription, SubscriptionStatus } from "../../domain/entities/user-subscription.entity";
import { AiUsageRecord } from "../../domain/entities/ai-usage-record.entity";
import { CreateUserSubscriptionData, UpdateUserSubscriptionData } from "../../domain/repositories/IUserSubscriptionRepository";
import { RecordAiUsageParams } from "../../domain/repositories/IAiUsageRepository";

import { SubscriptionPlanResponseDto } from "../dtos/response/subscription-plan-response.dto";
import { MySubscriptionResponseDto } from "../dtos/response/my-subscription-response.dto";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

interface SubscriptionRecord {
    id: string;
    code?: string;
    name?: string;
    description?: string | null;
    target_role?: string | null;
    value_type?: string;
    is_active?: boolean;
    is_popular?: boolean;
    trial_days?: unknown;
    created_at?: unknown;
    updated_at?: unknown;
    plan_id?: string;
    feature_id?: string;
    value?: unknown;
    limit_value?: unknown;
    tier?: string;
    price?: unknown;
    billing_period?: string;
    currency?: string;
    user_id?: string;
    status?: string;
    current_period_start?: unknown;
    current_period_end?: unknown;
    cancel_at_period_end?: boolean;
    canceled_at?: unknown;
    trial_start?: unknown;
    trial_end?: unknown;
    gateway_subscription_id?: string | null;
    gateway_customer_id?: string | null;
    metadata?: unknown;
    subscription_id?: string | null;
    feature_code?: string | null;
    tokens_used?: unknown;
    requests_count?: unknown;
    period_start?: unknown;
    period_end?: unknown;
}

export class SubscriptionMapper {
    static toTemporalInstant(val: unknown): Temporal.Instant | null {
        if (!val) return null;
        if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
            return val as Temporal.Instant;
        }
        const dateObj = this.parseDate(val);
        if (isNaN(dateObj.getTime())) return null;
        return Temporal.Instant.fromEpochMilliseconds(dateObj.getTime());
    }

    static parseDate(val: unknown): Date {
        if (!val) return new Date();
        if (val instanceof Date) return val;
        if (typeof val === "object" && val !== null) {
            if ("epochMilliseconds" in val) {
                const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
                return new Date(Number(epoch));
            }
            if (typeof (val as { toString?: () => string }).toString === "function") {
                const str = (val as { toString: () => string }).toString();
                const d = new Date(str);
                if (!isNaN(d.getTime())) return d;
            }
        }
        return new Date(val as string | number);
    }

    static toFeatureDomain(record: SubscriptionRecord): SubscriptionFeature {
        return new SubscriptionFeature(
            record.id,
            record.code ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            record.name ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            record.description ?? null,
            record.target_role as PlanTargetRole | null,
            record.value_type as FeatureValueType,
            Boolean(record.is_active),
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at)
        );
    }

    static toPlanFeatureDomain(record: SubscriptionRecord, feature?: SubscriptionFeature | null): SubscriptionPlanFeature {
        return new SubscriptionPlanFeature(
            record.id,
            record.plan_id ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            record.feature_id ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            String(record.value ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY),
            record.limit_value != null ? Number(record.limit_value) : null,
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at),
            feature
        );
    }

    static toPlanDomain(record: SubscriptionRecord, features: SubscriptionPlanFeature[] = []): SubscriptionPlan {
        return new SubscriptionPlan(
            record.id,
            record.name ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            record.description ?? null,
            record.target_role as PlanTargetRole,
            record.tier as PlanTier,
            record.billing_period as PlanBillingPeriod,
            Number(record.price ?? 0),
            record.currency ?? APPLICATION_CONSTANTS.SUBSCRIPTION.INR,
            Boolean(record.is_active),
            Boolean(record.is_popular),
            Number(record.trial_days ?? 0),
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at),
            features
        );
    }

    static toPlanResponseDto(plan: SubscriptionPlan): SubscriptionPlanResponseDto {
        return {
            id: plan.id,
            name: plan.name,
            tier: plan.tier,
            targetRole: plan.target_role,
            billingPeriod: plan.billing_period,
            price: plan.price,
            currency: plan.currency,
            description: plan.description ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            isActive: plan.is_active,
            features: plan.features.map((pf) => ({
                id: pf.id,
                code: pf.feature?.code ?? pf.feature_id,
                name: pf.feature?.name ?? pf.feature?.code ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
                valueType: pf.feature?.value_type ?? APPLICATION_CONSTANTS.SUBSCRIPTION.BOOLEAN,
                value: pf.value,
                limitValue: pf.limit_value,
                description: pf.feature?.description ?? undefined
            }))
        };
    }

    static toUserSubscriptionDomain(record: SubscriptionRecord, plan?: SubscriptionPlan | null): UserSubscription {
        return new UserSubscription(
            record.id,
            record.user_id ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            record.plan_id ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            record.status as SubscriptionStatus,
            this.parseDate(record.current_period_start),
            this.parseDate(record.current_period_end),
            Boolean(record.cancel_at_period_end),
            record.canceled_at ? this.parseDate(record.canceled_at) : null,
            record.trial_start ? this.parseDate(record.trial_start) : null,
            record.trial_end ? this.parseDate(record.trial_end) : null,
            record.gateway_subscription_id ?? null,
            record.gateway_customer_id ?? null,
            record.metadata ? (typeof record.metadata === "string" ? JSON.parse(record.metadata) : record.metadata as Record<string, unknown>) : null,
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at),
            plan
        );
    }

    static toUserSubscriptionPersistence(data: CreateUserSubscriptionData) {
        return {
            id: randomUUID() as never,
            user_id: data.userId as never,
            plan_id: data.planId as never,
            status: data.status as never,
            current_period_start: this.toTemporalInstant(data.currentPeriodStart) as never,
            current_period_end: this.toTemporalInstant(data.currentPeriodEnd) as never,
            cancel_at_period_end: Boolean(data.cancelAtPeriodEnd) as never,
            gateway_subscription_id: (data.gatewaySubscriptionId ?? null) as never,
            gateway_customer_id: (data.gatewayCustomerId ?? null) as never,
            metadata: (data.metadata ? JSON.stringify(data.metadata) : null) as never
        };
    }

    static toUserSubscriptionUpdatePersistence(data: UpdateUserSubscriptionData) {
        const payload: Record<string, unknown> = {};

        if (data.planId) payload.plan_id = data.planId;
        if (data.status) payload.status = data.status;
        if (data.currentPeriodStart) payload.current_period_start = this.toTemporalInstant(data.currentPeriodStart);
        if (data.currentPeriodEnd) payload.current_period_end = this.toTemporalInstant(data.currentPeriodEnd);
        if (data.cancelAtPeriodEnd !== undefined) payload.cancel_at_period_end = data.cancelAtPeriodEnd;
        if (data.canceledAt !== undefined) payload.canceled_at = data.canceledAt ? this.toTemporalInstant(data.canceledAt) : null;
        if (data.gatewaySubscriptionId !== undefined) payload.gateway_subscription_id = data.gatewaySubscriptionId;
        if (data.gatewayCustomerId !== undefined) payload.gateway_customer_id = data.gatewayCustomerId;
        if (data.metadata !== undefined) payload.metadata = data.metadata ? JSON.stringify(data.metadata) : null;

        return payload;
    }

    static toAiUsageDomain(record: SubscriptionRecord): AiUsageRecord {
        return new AiUsageRecord(
            record.id,
            record.user_id ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
            record.subscription_id ?? null,
            record.feature_code ?? APPLICATION_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS,
            Number(record.tokens_used ?? 0),
            Number(record.requests_count ?? 1),
            this.parseDate(record.period_start),
            this.parseDate(record.period_end),
            this.parseDate(record.created_at),
            this.parseDate(record.updated_at)
        );
    }

    static toAiUsagePersistence(params: RecordAiUsageParams, initialRequestsCount: number = 1) {
        return {
            id: randomUUID() as never,
            user_id: params.userId as never,
            subscription_id: (params.subscriptionId ?? null) as never,
            feature_code: (params.featureCode || APPLICATION_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS) as never,
            tokens_used: (params.tokensUsed || 0) as never,
            requests_count: initialRequestsCount as never,
            period_start: (params.periodStart ? this.toTemporalInstant(params.periodStart) : null) as never,
            period_end: (params.periodEnd ? this.toTemporalInstant(params.periodEnd) : null) as never
        };
    }

    static toMySubscriptionDto(
        plan: SubscriptionPlan,
        subscription?: UserSubscription | null,
        tokensUsed: number = 0
    ): MySubscriptionResponseDto {
        const now = new Date();
        const periodEnd = subscription ? this.parseDate(subscription.current_period_end) : null;
        const hasActive = Boolean(
            subscription &&
            (subscription.status === APPLICATION_CONSTANTS.SUBSCRIPTION.ACTIVE || subscription.status === APPLICATION_CONSTANTS.SUBSCRIPTION.TRIALING) &&
            periodEnd &&
            periodEnd > now
        );

        const isExpired = Boolean(
            subscription &&
            subscription.plan?.tier !== APPLICATION_CONSTANTS.SUBSCRIPTION.FREE &&
            (subscription.status === APPLICATION_CONSTANTS.SUBSCRIPTION.EXPIRED || (periodEnd && periodEnd <= now))
        );

        return {
            hasActiveSubscription: hasActive,
            subscriptionId: subscription?.id ?? null,
            status: hasActive ? (subscription?.status ?? APPLICATION_CONSTANTS.SUBSCRIPTION.ACTIVE) : (isExpired ? APPLICATION_CONSTANTS.SUBSCRIPTION.EXPIRED : APPLICATION_CONSTANTS.SUBSCRIPTION.FREE),
            tier: hasActive ? plan.tier : APPLICATION_CONSTANTS.SUBSCRIPTION.FREE,
            planId: plan.id,
            planName: plan.name,
            billingPeriod: plan.billing_period,
            price: hasActive ? plan.price : 0,
            currency: plan.currency,
            currentPeriodStart: subscription ? this.parseDate(subscription.current_period_start).toISOString() : null,
            currentPeriodEnd: subscription && periodEnd ? periodEnd.toISOString() : null,
            cancelAtPeriodEnd: subscription?.cancel_at_period_end ?? false,
            tokensUsed,
            features: (plan.features || []).map((f) => ({
                code: f.feature?.code ?? f.feature_id,
                name: f.feature?.name ?? f.feature?.code ?? APPLICATION_CONSTANTS.SUBSCRIPTION.EMPTY,
                value: f.value,
                limitValue: f.limit_value
            }))
        };
    }
}
