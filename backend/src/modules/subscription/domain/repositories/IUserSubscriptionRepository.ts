import { SubscriptionStatus, UserSubscription } from "../entities/user-subscription.entity";
import { GetSubscribersDto } from "../../application/dtos/request/get-subscribers.dto";
import { SubscriberResponseDto } from "../../application/dtos/response/subscriber-response.dto";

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
    findAllSubscribers(filter?: GetSubscribersDto): Promise<SubscriberResponseDto[]>;
    cancelSubscriber(id: string): Promise<SubscriberResponseDto | null>;
    extendPeriod(id: string, days: number): Promise<SubscriberResponseDto | null>;
}
