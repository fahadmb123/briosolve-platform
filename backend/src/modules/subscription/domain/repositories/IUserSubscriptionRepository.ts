import { SubscriptionStatus, UserSubscription } from "../entities/user-subscription.entity";

export interface CreateUserSubscriptionData {
    userId: string;
    planId: string;
    status: SubscriptionStatus;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    cancelAtPeriodEnd?: boolean;
    gatewaySubscriptionId?: string | null;
    gatewayCustomerId?: string | null;
    metadata?: Record<string, unknown> | null;
}

export interface UpdateUserSubscriptionData {
    planId?: string;
    status?: SubscriptionStatus;
    currentPeriodStart?: Date;
    currentPeriodEnd?: Date;
    cancelAtPeriodEnd?: boolean;
    canceledAt?: Date | null;
    gatewaySubscriptionId?: string | null;
    gatewayCustomerId?: string | null;
    metadata?: Record<string, unknown> | null;
}

export interface IUserSubscriptionRepository {
    findByUserId(userId: string): Promise<UserSubscription | null>;
    create(data: CreateUserSubscriptionData): Promise<UserSubscription | null>;
    update(id: string, data: UpdateUserSubscriptionData): Promise<UserSubscription | null>;
    cancel(id: string): Promise<UserSubscription | null>;
}
