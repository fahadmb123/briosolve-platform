import { PlanBillingPeriod, PlanTargetRole, PlanTier } from "../../../domain/entities/subscription-plan.entity";
import { SubscriptionStatus } from "../../../domain/entities/user-subscription.entity";

export type SubscriberResponseDto = {
    id: string;
    userId: string;
    userName: string;
    userEmail: string;
    userAvatar?: string;
    role: PlanTargetRole;
    planId: string;
    planName: string;
    planTier: PlanTier;
    status: SubscriptionStatus;
    billingPeriod: PlanBillingPeriod;
    price: number;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
    gatewaySubscriptionId?: string | null;
    gatewayCustomerId?: string | null;
    tokensUsed: number;
    tokensLimit: number;
    requestsCount: number;
    createdAt: string;
};
