import { PlanTier } from "../../../domain/entities/subscription-plan.entity";

export interface PlanFeatureValueDto {
    code: string;
    name: string;
    value: string;
    limitValue?: number | null;
}

export interface MySubscriptionResponseDto {
    hasActiveSubscription: boolean;
    subscriptionId: string | null;
    status: string;
    tier: PlanTier;
    planId: string;
    planName: string;
    billingPeriod: string;
    price: number;
    currency: string;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    tokensUsed?: number;
    features: PlanFeatureValueDto[];
}
