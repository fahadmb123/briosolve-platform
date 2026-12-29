import { db } from "../../../../shared/database/client";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export async function isProviderVerifiedPro(userId: string): Promise<boolean> {
    if (!userId) return false;
    const now = new Date();
    const activeSub = await db.orm.public.subscriptions
        .where({ user_id: userId as never, status: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ACTIVE as never })
        .orderBy((s) => s.created_at.desc())
        .first();

    if (!activeSub || SubscriptionMapper.parseDate(activeSub.current_period_end) <= now) {
        return false;
    }

    const plan = await db.orm.public.subscription_plans.where({ id: activeSub.plan_id }).first();
    return Boolean(plan && (plan.tier === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PRO || plan.tier === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PREMIUM));
}

export async function batchCheckVerifiedProStatus(userIds: string[]): Promise<Map<string, boolean>> {
    const result = new Map<string, boolean>();
    if (!userIds || userIds.length === 0) return result;

    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
    const now = new Date();

    const activeSubs = await db.orm.public.subscriptions
        .where({ status: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ACTIVE as never })
        .all();

    const validSubs = activeSubs.filter(
        (s) => uniqueIds.includes(s.user_id) && SubscriptionMapper.parseDate(s.current_period_end) > now
    );

    if (validSubs.length === 0) {
        uniqueIds.forEach((id) => result.set(id, false));
        return result;
    }

    const planIds = Array.from(new Set(validSubs.map((s) => s.plan_id)));
    const allPlans = await db.orm.public.subscription_plans.all();
    const proPlanIds = new Set(
        allPlans
            .filter((p) => planIds.includes(p.id) && (p.tier === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PRO || p.tier === INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PREMIUM))
            .map((p) => p.id)
    );

    const verifiedUserIds = new Set(
        validSubs.filter((s) => proPlanIds.has(s.plan_id)).map((s) => s.user_id)
    );

    uniqueIds.forEach((id) => {
        result.set(id, verifiedUserIds.has(id));
    });

    return result;
}
