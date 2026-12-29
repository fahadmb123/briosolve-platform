import { randomUUID } from "crypto";
import { db } from "../../../../shared/database/client";
import { ISubscriptionPlanRepository } from "../../domain/repositories/ISubscriptionPlanRepository";
import { PlanBillingPeriod, PlanTargetRole, PlanTier, SubscriptionPlan } from "../../domain/entities/subscription-plan.entity";
import { SubscriptionPlanFeature } from "../../domain/entities/subscription-plan-feature.entity";
import { SubscriptionFeature } from "../../domain/entities/subscription-feature.entity";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

const DEFAULT_FEATURES = [
    { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_VIDEO_CALLING, name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_VIDEO_CALL_ACCESS, description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_AND_VIDEO_CALL_ACCESS_WITH_CONNECTED_CONTA, value_type: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.BOOLEAN },
    { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PROVIDER_SERVICES_LIMIT, name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MAX_SERVICES_ON_PROFILE, description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MAXIMUM_NUMBER_OF_SERVICE_OFFERINGS_LISTED_ON_PR, target_role: USER_ROLES.PROVIDER, value_type: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.NUMERIC },
    { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VERIFIED_BADGE, name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VERIFIED_PRO_BADGE, description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VERIFIED_CHECKMARK_DISPLAYED_ON_PROFILE_AND_PROP, target_role: USER_ROLES.PROVIDER, value_type: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.BOOLEAN },
    { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS, name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_MONTHLY_TOKENS, description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY_AI_TOKEN_ALLOWANCE_FOR_SMART_ASSISTANT_C, value_type: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.NUMERIC },
    { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_SESSIONS_LIMIT, name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_MAX_CHAT_SESSIONS, description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MAXIMUM_ACTIVE_CONCURRENT_AI_CHAT_CONVERSATIONS, value_type: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.NUMERIC },
    { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_CONTEXT_LENGTH, name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_CONTEXT_MEMORY_LENGTH, description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.NUMBER_OF_PAST_MESSAGES_REMEMBERED_PER_AI_CONVER, value_type: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.NUMERIC }
];

const DEFAULT_PLANS = [
    {
        name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.CUSTOMER_FREE,
        tier: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.FREE,
        target_role: USER_ROLES.CUSTOMER,
        billing_period: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY,
        price: 0,
        currency: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR,
        description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STANDARD_QUOTE_REQUESTS_AND_TEXT_CHAT_VOICE_AND_,
        is_active: true,
        features: [
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_VIDEO_CALLING, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.FALSE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_0, limit_value: 0 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_SESSIONS_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_0, limit_value: 0 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_CONTEXT_LENGTH, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_0, limit_value: 0 }
        ]
    },
    {
        name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.CUSTOMER_PLUS,
        tier: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PLUS,
        target_role: USER_ROLES.CUSTOMER,
        billing_period: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY,
        price: 499,
        currency: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR,
        description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.UNLOCKS_VOICE_AND_VIDEO_CALLS_WITH_PROVIDERS_PLU,
        is_active: true,
        features: [
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_VIDEO_CALLING, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRUE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_50000, limit_value: 50000 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_SESSIONS_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_10, limit_value: 10 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_CONTEXT_LENGTH, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_10, limit_value: 10 }
        ]
    },
    {
        name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.CUSTOMER_PREMIUM,
        tier: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PREMIUM,
        target_role: USER_ROLES.CUSTOMER,
        billing_period: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY,
        price: 999,
        currency: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR,
        description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.UNLIMITED_VOICE_AND_VIDEO_CALLS_UNLIMITED_AI_ASS,
        is_active: true,
        features: [
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_VIDEO_CALLING, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRUE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_1, limit_value: -1 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_SESSIONS_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_1, limit_value: -1 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_CONTEXT_LENGTH, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_30, limit_value: 30 }
        ]
    },
    {
        name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PROVIDER_FREE,
        tier: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.FREE,
        target_role: USER_ROLES.PROVIDER,
        billing_period: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY,
        price: 0,
        currency: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR,
        description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STARTER_TIER_FOR_NEW_TRADE_SPECIALISTS_WITH_BASI,
        is_active: true,
        features: [
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_VIDEO_CALLING, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.FALSE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PROVIDER_SERVICES_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_3, limit_value: 3 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VERIFIED_BADGE, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.FALSE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_0, limit_value: 0 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_SESSIONS_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_0, limit_value: 0 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_CONTEXT_LENGTH, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_0, limit_value: 0 }
        ]
    },
    {
        name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PROVIDER_PRO,
        tier: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PRO,
        target_role: USER_ROLES.PROVIDER,
        billing_period: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY,
        price: 1499,
        currency: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR,
        description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ACCELERATE_YOUR_TRADE_BUSINESS_WITH_AI_INSIGHTS_,
        is_active: true,
        features: [
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_VIDEO_CALLING, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRUE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PROVIDER_SERVICES_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_15, limit_value: 15 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VERIFIED_BADGE, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRUE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_50000, limit_value: 50000 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_SESSIONS_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_15, limit_value: 15 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_CONTEXT_LENGTH, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_15, limit_value: 15 }
        ]
    },
    {
        name: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PROVIDER_PREMIUM,
        tier: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PREMIUM,
        target_role: USER_ROLES.PROVIDER,
        billing_period: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY,
        price: 2999,
        currency: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR,
        description: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ULTIMATE_POWER_TOOLS_FOR_ENTERPRISE_AGENCIES_UNL,
        is_active: true,
        features: [
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VOICE_VIDEO_CALLING, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRUE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PROVIDER_SERVICES_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_1, limit_value: -1 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VERIFIED_BADGE, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.TRUE, limit_value: null },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_1, limit_value: -1 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_SESSIONS_LIMIT, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_1, limit_value: -1 },
            { code: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_CONTEXT_LENGTH, value: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_30, limit_value: 30 }
        ]
    }
];

export class PrismaSubscriptionPlanRepository implements ISubscriptionPlanRepository {
    private async _buildPlansWithFeatures(plansRows: Array<Parameters<typeof SubscriptionMapper.toPlanDomain>[0]>): Promise<SubscriptionPlan[]> {
        if (plansRows.length === 0) return [];

        const [planFeaturesRows, featuresRows] = await Promise.all([
            db.orm.public.subscription_plan_features.all(),
            db.orm.public.subscription_features.all()
        ]);

        const featureMap = new Map<string, SubscriptionFeature>();
        for (const f of featuresRows) {
            featureMap.set(f.id, SubscriptionMapper.toFeatureDomain(f));
        }

        const planFeaturesMap = new Map<string, SubscriptionPlanFeature[]>();
        for (const pf of planFeaturesRows) {
            const list = planFeaturesMap.get(pf.plan_id) || [];
            const feature = featureMap.get(pf.feature_id) || null;
            list.push(SubscriptionMapper.toPlanFeatureDomain(pf, feature));
            planFeaturesMap.set(pf.plan_id, list);
        }

        return plansRows.map((p) => {
            const features = planFeaturesMap.get(p.id) || [];
            return SubscriptionMapper.toPlanDomain(p, features);
        });
    }

    async seedDefaultsIfEmpty(): Promise<void> {
        const featureIdMap = new Map<string, string>();
        const existingFeatures = await db.orm.public.subscription_features.all();
        for (const f of existingFeatures) {
            featureIdMap.set(f.code, f.id);
        }

        for (const df of DEFAULT_FEATURES) {
            if (!featureIdMap.has(df.code)) {
                const id = randomUUID();
                await db.orm.public.subscription_features.create({
                    id: id as never,
                    code: df.code as never,
                    name: df.name as never,
                    description: df.description as never,
                    target_role: ((df as { target_role?: string | null }).target_role ?? null) as never,
                    value_type: df.value_type as never,
                    is_active: true as never
                } as never);
                featureIdMap.set(df.code, id);
            }
        }

        const existingPlans = await db.orm.public.subscription_plans.all();
        if (existingPlans.length === 0) {
            for (const dp of DEFAULT_PLANS) {
                const planId = randomUUID();
                await db.orm.public.subscription_plans.create({
                    id: planId as never,
                    name: dp.name as never,
                    description: dp.description as never,
                    target_role: dp.target_role as never,
                    tier: dp.tier as never,
                    billing_period: dp.billing_period as never,
                    price: dp.price as never,
                    currency: dp.currency as never,
                    is_active: dp.is_active as never,
                    is_popular: false as never,
                    trial_days: 0 as never
                } as never);

                for (const pf of dp.features) {
                    const featId = featureIdMap.get(pf.code);
                    if (featId) {
                        await db.orm.public.subscription_plan_features.create({
                            id: randomUUID() as never,
                            plan_id: planId as never,
                            feature_id: featId as never,
                            value: pf.value as never,
                            limit_value: (pf.limit_value ?? null) as never
                        } as never);
                    }
                }
            }
            return;
        }

        const existingPlanFeatures = await db.orm.public.subscription_plan_features.all();
        const planFeatureKeySet = new Set<string>();
        for (const epf of existingPlanFeatures) {
            planFeatureKeySet.add(`${epf.plan_id}:${epf.feature_id}`);
        }

        for (const plan of existingPlans) {
            const matchingDefaultPlan = DEFAULT_PLANS.find(
                (dp) => dp.target_role === plan.target_role && dp.tier === plan.tier
            );
            if (!matchingDefaultPlan) continue;

            for (const feat of matchingDefaultPlan.features) {
                const featId = featureIdMap.get(feat.code);
                if (featId && !planFeatureKeySet.has(`${plan.id}:${featId}`)) {
                    await db.orm.public.subscription_plan_features.create({
                        id: randomUUID() as never,
                        plan_id: plan.id as never,
                        feature_id: featId as never,
                        value: feat.value as never,
                        limit_value: (feat.limit_value ?? null) as never
                    } as never);
                    planFeatureKeySet.add(`${plan.id}:${featId}`);
                }
            }
        }
    }

    async findAll(targetRole?: PlanTargetRole): Promise<SubscriptionPlan[]> {
        await this.seedDefaultsIfEmpty();
        let plansQuery = db.orm.public.subscription_plans;

        if (targetRole) {
            plansQuery = plansQuery.where({ target_role: targetRole as never });
        }

        const plans = await plansQuery.orderBy((p) => p.price.asc()).all();
        return this._buildPlansWithFeatures(plans);
    }

    async findAllActive(targetRole?: PlanTargetRole): Promise<SubscriptionPlan[]> {
        await this.seedDefaultsIfEmpty();
        let plansQuery = db.orm.public.subscription_plans
            .where({ is_active: true as never });

        if (targetRole) {
            plansQuery = plansQuery.where({ target_role: targetRole as never });
        }

        const plans = await plansQuery.orderBy((p) => p.price.asc()).all();
        return this._buildPlansWithFeatures(plans);
    }

    async findById(id: string): Promise<SubscriptionPlan | null> {
        const plan = await db.orm.public.subscription_plans
            .where({ id: id as never })
            .first();

        if (!plan) return null;
        const [built] = await this._buildPlansWithFeatures([plan]);
        return built || null;
    }

    async findByTier(
        targetRole: PlanTargetRole,
        tier: PlanTier,
        billingPeriod: PlanBillingPeriod = INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MONTHLY
    ): Promise<SubscriptionPlan | null> {
        const plan = await db.orm.public.subscription_plans
            .where({
                target_role: targetRole as never,
                tier: tier as never,
                billing_period: billingPeriod as never,
                is_active: true as never
            })
            .first();

        if (!plan) return null;
        const [built] = await this._buildPlansWithFeatures([plan]);
        return built || null;
    }

    async updatePlan(id: string, data: { name?: string; price?: number; description?: string; isActive?: boolean }): Promise<SubscriptionPlan | null> {
        const payload: Record<string, unknown> = {};
        if (data.name !== undefined) payload.name = data.name;
        if (data.price !== undefined) payload.price = data.price;
        if (data.description !== undefined) payload.description = data.description;
        if (data.isActive !== undefined) payload.is_active = data.isActive;

        await db.orm.public.subscription_plans
            .where({ id: id as never })
            .update(payload as never);

        return this.findById(id);
    }

    async updatePlanFeature(planId: string, featureCode: string, value: string, limitValue?: number | null): Promise<void> {
        const feature = await db.orm.public.subscription_features
            .where({ code: featureCode as never })
            .first();

        if (!feature) return;

        const existingPf = await db.orm.public.subscription_plan_features
            .where({ plan_id: planId as never, feature_id: feature.id as never })
            .first();

        const parsedLimit = limitValue !== undefined ? limitValue : (isNaN(Number(value)) ? null : Number(value));

        if (existingPf) {
            await db.orm.public.subscription_plan_features
                .where({ id: existingPf.id as never })
                .update({
                    value: String(value),
                    limit_value: parsedLimit
                } as never);
        } else {
            await db.orm.public.subscription_plan_features.create({
                id: randomUUID() as never,
                plan_id: planId as never,
                feature_id: feature.id as never,
                value: String(value),
                limit_value: parsedLimit
            } as never);
        }
    }
}
