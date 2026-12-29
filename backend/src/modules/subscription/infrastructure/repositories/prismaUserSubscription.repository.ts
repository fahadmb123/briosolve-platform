import { db } from "../../../../shared/database/client";
import { IUserSubscriptionRepository, CreateUserSubscriptionData, UpdateUserSubscriptionData } from "../../domain/repositories/IUserSubscriptionRepository";
import { UserSubscription, SubscriptionStatus } from "../../domain/entities/user-subscription.entity";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";
import { ISubscriptionPlanRepository } from "../../domain/repositories/ISubscriptionPlanRepository";
import { GetSubscribersDto } from "../../application/dtos/request/get-subscribers.dto";
import { SubscriberResponseDto } from "../../application/dtos/response/subscriber-response.dto";
import { randomUUID } from "crypto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class PrismaUserSubscriptionRepository implements IUserSubscriptionRepository {
    constructor(private readonly _planRepository: ISubscriptionPlanRepository) {}

    async findByUserId(userId: string): Promise<UserSubscription | null> {
        const records = await db.orm.public.subscriptions
            .where({ user_id: userId as never })
            .orderBy((s) => s.created_at.desc())
            .all();

        if (records.length === 0) return null;

        const now = new Date();
        const activeSub = records.find((r) => (r.status === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ACTIVE || r.status === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRIALING) && SubscriptionMapper.parseDate(r.current_period_end) > now) || records[0];

        if ((activeSub.status === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ACTIVE || activeSub.status === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRIALING) && SubscriptionMapper.parseDate(activeSub.current_period_end) <= now) {
            await db.orm.public.subscriptions
                .where({ id: activeSub.id as never })
                .update({ status: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.EXPIRED as never } as never);
            activeSub.status = INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.EXPIRED;
        }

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
                canceled_at: SubscriptionMapper.toTemporalInstant(new Date()) as never
            } as never);

        if (!canceled) return null;
        const plan = await this._planRepository.findById(canceled.plan_id);
        return SubscriptionMapper.toUserSubscriptionDomain(canceled, plan);
    }

    async findAllSubscribers(filter?: GetSubscribersDto): Promise<SubscriberResponseDto[]> {
        const [subRows, userRows, plans, usageRows] = await Promise.all([
            db.orm.public.subscriptions.all(),
            db.orm.public.users.all(),
            this._planRepository.findAll(),
            db.orm.public.ai_usage_records.all()
        ]);

        if (subRows.length === 0 && userRows.length > 0 && plans.length > 0) {
            await this.seedInitialSubscribers(userRows, plans);
            return this.findAllSubscribers(filter);
        }

        const userMap = new Map(userRows.map((u) => [u.id, u]));
        const planMap = new Map(plans.map((p) => [p.id, p]));

        const usageMap = new Map<string, number>();
        for (const u of usageRows) {
            if (u.subscription_id) {
                const current = usageMap.get(u.subscription_id) || 0;
                usageMap.set(u.subscription_id, current + u.tokens_used);
            }
        }

        const now = new Date();
        let list: SubscriberResponseDto[] = subRows.map((sub) => {
            const user = userMap.get(sub.user_id);
            const plan = planMap.get(sub.plan_id);

            const isExpired = (sub.status === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ACTIVE || sub.status === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRIALING) && SubscriptionMapper.parseDate(sub.current_period_end) <= now;
            const computedStatus = isExpired ? (INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.EXPIRED as SubscriptionStatus) : (sub.status as SubscriptionStatus);

            if (isExpired && sub.status !== INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.EXPIRED) {
                db.orm.public.subscriptions
                    .where({ id: sub.id as never })
                    .update({ status: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.EXPIRED as never } as never)
                    .catch(() => {});
            }

            const tokenFeat = plan?.features.find((f) => f.feature?.code === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS);
            const tokensLimit = tokenFeat ? (tokenFeat.limit_value ?? Number(tokenFeat.value)) : 0;
            const tokensUsed = usageMap.get(sub.id) || 0;

            return {
                id: sub.id,
                userId: sub.user_id,
                userName: user?.name || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MEMBER,
                userEmail: user?.email || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.USER_EXAMPLE_COM,
                role: plan?.target_role || (user?.role === USER_ROLES.PROVIDER ? USER_ROLES.PROVIDER : USER_ROLES.CUSTOMER),
                planId: sub.plan_id,
                planName: plan?.name || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.FREE_TIER,
                planTier: plan?.tier || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.FREE,
                status: computedStatus,
                billingPeriod: plan?.billing_period || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY,
                price: plan?.price || 0,
                currentPeriodStart: SubscriptionMapper.parseDate(sub.current_period_start).toISOString(),
                currentPeriodEnd: SubscriptionMapper.parseDate(sub.current_period_end).toISOString(),
                cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
                gatewaySubscriptionId: sub.gateway_subscription_id,
                gatewayCustomerId: sub.gateway_customer_id,
                tokensUsed,
                tokensLimit,
                requestsCount: Math.round(tokensUsed / 120),
                createdAt: SubscriptionMapper.parseDate(sub.created_at).toISOString()
            };
        });

        if (filter?.search?.trim()) {
            const q = filter.search.toLowerCase();
            list = list.filter((s) => s.userName.toLowerCase().includes(q) || s.userEmail.toLowerCase().includes(q));
        }

        if (filter?.role && filter.role !== INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ALL) {
            list = list.filter((s) => s.role === filter.role);
        }

        if (filter?.tier && filter.tier !== INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ALL) {
            list = list.filter((s) => s.planTier === filter.tier);
        }

        if (filter?.status && filter.status !== INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ALL) {
            list = list.filter((s) => s.status === filter.status);
        }

        return list;
    }

    async cancelSubscriber(id: string): Promise<SubscriberResponseDto | null> {
        await db.orm.public.subscriptions
            .where({ id: id as never })
            .update({
                status: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.CANCELED as never,
                cancel_at_period_end: true as never,
                canceled_at: SubscriptionMapper.toTemporalInstant(new Date()) as never
            } as never);

        const list = await this.findAllSubscribers();
        return list.find((s) => s.id === id) || null;
    }

    async extendPeriod(id: string, days: number): Promise<SubscriberResponseDto | null> {
        const existing = await db.orm.public.subscriptions
            .where({ id: id as never })
            .first();

        if (!existing) return null;

        const currentEnd = SubscriptionMapper.parseDate(existing.current_period_end).getTime();
        const baseTime = currentEnd > Date.now() ? currentEnd : Date.now();
        const nextEnd = new Date(baseTime + days * 86400000);

        await db.orm.public.subscriptions
            .where({ id: id as never })
            .update({
                current_period_end: SubscriptionMapper.toTemporalInstant(nextEnd) as never,
                status: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ACTIVE as never
            } as never);

        const list = await this.findAllSubscribers();
        return list.find((s) => s.id === id) || null;
    }

    private async seedInitialSubscribers(users: Array<{ id: string; role?: string }>, plans: Array<{ id: string; tier?: string; target_role?: string | null }>): Promise<void> {
        const eligibleUsers = users.filter((u) => u.role === USER_ROLES.CUSTOMER || u.role === USER_ROLES.PROVIDER).slice(0, 10);
        const customerPlans = plans.filter((p) => p.target_role === USER_ROLES.CUSTOMER);
        const providerPlans = plans.filter((p) => p.target_role === USER_ROLES.PROVIDER);

        for (let i = 0; i < eligibleUsers.length; i++) {
            const user = eligibleUsers[i];
            const matchingPlans = user.role === USER_ROLES.CUSTOMER ? customerPlans : providerPlans;
            if (matchingPlans.length === 0) continue;

            const plan = matchingPlans[i % matchingPlans.length];
            const now = Date.now();
            const subId = randomUUID();

            await db.orm.public.subscriptions.create({
                id: subId as never,
                user_id: user.id as never,
                plan_id: plan.id as never,
                status: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ACTIVE as never,
                current_period_start: SubscriptionMapper.toTemporalInstant(new Date(now - 10 * 86400000)) as never,
                current_period_end: SubscriptionMapper.toTemporalInstant(new Date(now + 20 * 86400000)) as never,
                cancel_at_period_end: false as never,
                gateway_customer_id: `cust_${user.id.slice(0, 8)}` as never,
                gateway_subscription_id: `sub_${subId.slice(0, 8)}` as never,
                created_at: SubscriptionMapper.toTemporalInstant(new Date(now - 10 * 86400000)) as never
            } as never);
        }
    }
}
