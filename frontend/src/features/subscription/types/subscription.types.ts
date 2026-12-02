export type PlanTargetRole = 'CUSTOMER' | 'PROVIDER';
export type PlanTier = 'FREE' | 'PLUS' | 'PRO' | 'PREMIUM';
export type PlanBillingPeriod = 'MONTHLY' | 'YEARLY';
export type SubscriptionStatus = 'ACTIVE' | 'CANCELED' | 'PAST_DUE' | 'INCOMPLETE' | 'TRIALING';
export type PaymentStatus = 'COMPLETED' | 'PENDING' | 'FAILED' | 'REFUNDED';

export interface PlanFeatureItem {
    id: string;
    code: string;
    name: string;
    valueType: 'BOOLEAN' | 'NUMERIC' | 'TEXT';
    value: string;
    limitValue?: number | null;
    description?: string;
    isHighlight?: boolean;
}

export interface AdminPlanItem {
    id: string;
    name: string;
    tier: PlanTier;
    targetRole: PlanTargetRole;
    billingPeriod: PlanBillingPeriod;
    price: number;
    currency: string;
    description: string;
    isActive: boolean;
    features: PlanFeatureItem[];
}

export interface AdminSubscriberItem {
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
}

export interface AdminSubscriptionTransaction {
    id: string;
    gatewayPaymentId: string;
    gatewayOrderId: string;
    userId: string;
    userName: string;
    userEmail: string;
    planName: string;
    role: PlanTargetRole;
    amount: number;
    currency: string;
    paymentMethod: string;
    status: PaymentStatus;
    createdAt: string;
    invoiceUrl?: string;
}

export interface UserSubscriptionDetail {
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
    features: {
        code: string;
        name: string;
        value: string;
        limitValue?: number | null;
    }[];
}

export interface SubscriptionKpiMetrics {
    activeSubscribers: number;
    activeSubscribersGrowth: number;
    monthlyRecurringRevenue: number;
    mrrGrowth: number;
    customerSubscribersCount: number;
    providerSubscribersCount: number;
    churnRatePercentage: number;
}

export interface SubscriptionOrderResponse {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
    planId: string;
    planName: string;
}

export interface VerifySubscriptionPaymentPayload {
    planId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
}
