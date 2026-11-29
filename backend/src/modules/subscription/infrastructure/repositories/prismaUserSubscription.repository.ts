import { randomUUID } from "crypto";
import { db } from "../../../../shared/database/client";
import { IUserSubscriptionRepository, CreateUserSubscriptionData, UpdateUserSubscriptionData } from "../../domain/repositories/IUserSubscriptionRepository";
import { UserSubscription } from "../../domain/entities/user-subscription.entity";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";
import { ISubscriptionPlanRepository } from "../../domain/repositories/ISubscriptionPlanRepository";

export class PrismaUserSubscriptionRepository implements IUserSubscriptionRepository {
    constructor(private readonly _planRepository: ISubscriptionPlanRepository) {}

    async findByUserId(userId: string): Promise<UserSubscription | null> {
        const records = await db.orm.public.subscriptions
            .where({ user_id: userId as never })
            .orderBy((s) => s.created_at.desc())
            .all();

        if (records.length === 0) return null;

        const activeSub = records.find((r) => r.status === "ACTIVE" || r.status === "TRIALING") || records[0];
        const plan = await this._planRepository.findById(activeSub.plan_id);

        return SubscriptionMapper.toUserSubscriptionDomain(activeSub, plan);
    }

    async create(data: CreateUserSubscriptionData): Promise<UserSubscription> {
        const id = randomUUID();
        const created = await db.orm.public.subscriptions.create({
            id: id as never,
            user_id: data.userId as never,
            plan_id: data.planId as never,
            status: data.status as never,
            current_period_start: data.currentPeriodStart as never,
            current_period_end: data.currentPeriodEnd as never,
            cancel_at_period_end: Boolean(data.cancelAtPeriodEnd) as never,
            gateway_subscription_id: (data.gatewaySubscriptionId ?? null) as never,
            gateway_customer_id: (data.gatewayCustomerId ?? null) as never,
            metadata: (data.metadata ? JSON.stringify(data.metadata) : null) as never
        } as never);

        const plan = await this._planRepository.findById(created.plan_id);
        return SubscriptionMapper.toUserSubscriptionDomain(created, plan);
    }

    async update(id: string, data: UpdateUserSubscriptionData): Promise<UserSubscription> {
        const updatePayload: Record<string, unknown> = {};

        if (data.planId) updatePayload.plan_id = data.planId;
        if (data.status) updatePayload.status = data.status;
        if (data.currentPeriodStart) updatePayload.current_period_start = data.currentPeriodStart;
        if (data.currentPeriodEnd) updatePayload.current_period_end = data.currentPeriodEnd;
        if (data.cancelAtPeriodEnd !== undefined) updatePayload.cancel_at_period_end = data.cancelAtPeriodEnd;
        if (data.canceledAt !== undefined) updatePayload.canceled_at = data.canceledAt;
        if (data.gatewaySubscriptionId !== undefined) updatePayload.gateway_subscription_id = data.gatewaySubscriptionId;
        if (data.gatewayCustomerId !== undefined) updatePayload.gateway_customer_id = data.gatewayCustomerId;
        if (data.metadata !== undefined) updatePayload.metadata = data.metadata ? JSON.stringify(data.metadata) : null;

        const updated = await db.orm.public.subscriptions
            .where({ id: id as never })
            .update(updatePayload as never);

        if (!updated) {
            throw new Error(`Subscription with id ${id} not found`);
        }

        const plan = await this._planRepository.findById(updated.plan_id);
        return SubscriptionMapper.toUserSubscriptionDomain(updated, plan);
    }

    async cancel(id: string): Promise<UserSubscription> {
        const canceled = await db.orm.public.subscriptions
            .where({ id: id as never })
            .update({
                cancel_at_period_end: true as never,
                canceled_at: new Date() as never
            } as never);

        if (!canceled) {
            throw new Error(`Subscription with id ${id} not found`);
        }

        const plan = await this._planRepository.findById(canceled.plan_id);
        return SubscriptionMapper.toUserSubscriptionDomain(canceled, plan);
    }
}
