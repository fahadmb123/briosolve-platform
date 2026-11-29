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

    async create(data: CreateUserSubscriptionData): Promise<UserSubscription | null> {
        const persistenceData = SubscriptionMapper.toUserSubscriptionPersistence(data);
        const created = await db.orm.public.subscriptions.create(persistenceData as never);

        if (!created) return null;
        const plan = await this._planRepository.findById(created.plan_id);
        return SubscriptionMapper.toUserSubscriptionDomain(created, plan);
    }

    async update(id: string, data: UpdateUserSubscriptionData): Promise<UserSubscription | null> {
        const updatePayload = SubscriptionMapper.toUserSubscriptionUpdatePersistence(data);
        const updated = await db.orm.public.subscriptions
            .where({ id: id as never })
            .update(updatePayload as never);

        if (!updated) return null;
        const plan = await this._planRepository.findById(updated.plan_id);
        return SubscriptionMapper.toUserSubscriptionDomain(updated, plan);
    }

    async cancel(id: string): Promise<UserSubscription | null> {
        const canceled = await db.orm.public.subscriptions
            .where({ id: id as never })
            .update({
                cancel_at_period_end: true as never,
                canceled_at: new Date() as never
            } as never);

        if (!canceled) return null;
        const plan = await this._planRepository.findById(canceled.plan_id);
        return SubscriptionMapper.toUserSubscriptionDomain(canceled, plan);
    }
}
