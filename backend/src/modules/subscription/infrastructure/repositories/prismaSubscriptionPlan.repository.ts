import { randomUUID } from "crypto";
import { db } from "../../../../shared/database/client";
import { ISubscriptionPlanRepository } from "../../domain/repositories/ISubscriptionPlanRepository";
import { PlanBillingPeriod, PlanTargetRole, PlanTier, SubscriptionPlan } from "../../domain/entities/subscription-plan.entity";
import { SubscriptionPlanFeature } from "../../domain/entities/subscription-plan-feature.entity";
import { SubscriptionFeature } from "../../domain/entities/subscription-feature.entity";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";

const DEFAULT_FEATURES = [
    { code: "voice_video_calling", name: "Voice & Video Call Access", description: "Voice and video call access with connected contacts (Chat messaging is free)", value_type: "BOOLEAN" as const },
    { code: "provider_services_limit", name: "Max Services on Profile", description: "Maximum number of service offerings listed on profile", target_role: "PROVIDER" as const, value_type: "NUMERIC" as const },
    { code: "verified_badge", name: "Verified Pro Badge", description: "Verified checkmark displayed on profile and proposals", target_role: "PROVIDER" as const, value_type: "BOOLEAN" as const },
    { code: "ai_assistant_access", name: "AI Monthly Tokens", description: "Monthly AI token allowance for smart assistant conversations", value_type: "NUMERIC" as const },
    { code: "ai_sessions_limit", name: "AI Max Chat Sessions", description: "Maximum active concurrent AI chat conversations", value_type: "NUMERIC" as const },
    { code: "ai_context_length", name: "AI Context Memory Length", description: "Number of past messages remembered per AI conversation", value_type: "NUMERIC" as const }
];

const DEFAULT_PLANS = [
    {
        name: "Customer Free",
        tier: "FREE" as const,
        target_role: "CUSTOMER" as const,
        billing_period: "MONTHLY" as const,
        price: 0,
        currency: "INR",
        description: "Standard quote requests and text chat. Voice and video calls are locked until upgraded.",
        is_active: true,
        features: [
            { code: "voice_video_calling", value: "false", limit_value: null },
            { code: "ai_assistant_access", value: "0", limit_value: 0 },
            { code: "ai_sessions_limit", value: "0", limit_value: 0 },
            { code: "ai_context_length", value: "0", limit_value: 0 }
        ]
    },
    {
        name: "Customer Plus",
        tier: "PLUS" as const,
        target_role: "CUSTOMER" as const,
        billing_period: "MONTHLY" as const,
        price: 499,
        currency: "INR",
        description: "Unlocks voice and video calls with providers, plus 50,000 monthly AI assistant tokens.",
        is_active: true,
        features: [
            { code: "voice_video_calling", value: "true", limit_value: null },
            { code: "ai_assistant_access", value: "50000", limit_value: 50000 },
            { code: "ai_sessions_limit", value: "10", limit_value: 10 },
            { code: "ai_context_length", value: "10", limit_value: 10 }
        ]
    },
    {
        name: "Customer Premium",
        tier: "PREMIUM" as const,
        target_role: "CUSTOMER" as const,
        billing_period: "MONTHLY" as const,
        price: 999,
        currency: "INR",
        description: "Unlimited voice and video calls, unlimited AI assistant tokens, and dedicated priority support.",
        is_active: true,
        features: [
            { code: "voice_video_calling", value: "true", limit_value: null },
            { code: "ai_assistant_access", value: "-1", limit_value: -1 },
            { code: "ai_sessions_limit", value: "-1", limit_value: -1 },
            { code: "ai_context_length", value: "30", limit_value: 30 }
        ]
    },
    {
        name: "Provider Free",
        tier: "FREE" as const,
        target_role: "PROVIDER" as const,
        billing_period: "MONTHLY" as const,
        price: 0,
        currency: "INR",
        description: "Starter tier for new trade specialists with basic directory catalog listing (up to 3 services).",
        is_active: true,
        features: [
            { code: "voice_video_calling", value: "false", limit_value: null },
            { code: "provider_services_limit", value: "3", limit_value: 3 },
            { code: "verified_badge", value: "false", limit_value: null },
            { code: "ai_assistant_access", value: "0", limit_value: 0 },
            { code: "ai_sessions_limit", value: "0", limit_value: 0 },
            { code: "ai_context_length", value: "0", limit_value: 0 }
        ]
    },
    {
        name: "Provider Pro",
        tier: "PRO" as const,
        target_role: "PROVIDER" as const,
        billing_period: "MONTHLY" as const,
        price: 1499,
        currency: "INR",
        description: "Accelerate your trade business with AI insights, verified trust badge, and 15 catalog services.",
        is_active: true,
        features: [
            { code: "voice_video_calling", value: "true", limit_value: null },
            { code: "provider_services_limit", value: "15", limit_value: 15 },
            { code: "verified_badge", value: "true", limit_value: null },
            { code: "ai_assistant_access", value: "50000", limit_value: 50000 },
            { code: "ai_sessions_limit", value: "15", limit_value: 15 },
            { code: "ai_context_length", value: "15", limit_value: 15 }
        ]
    },
    {
        name: "Provider Premium",
        tier: "PREMIUM" as const,
        target_role: "PROVIDER" as const,
        billing_period: "MONTHLY" as const,
        price: 2999,
        currency: "INR",
        description: "Ultimate power tools for enterprise agencies: unlimited services, verified badge, and unlimited AI assistant.",
        is_active: true,
        features: [
            { code: "voice_video_calling", value: "true", limit_value: null },
            { code: "provider_services_limit", value: "-1", limit_value: -1 },
            { code: "verified_badge", value: "true", limit_value: null },
            { code: "ai_assistant_access", value: "-1", limit_value: -1 },
            { code: "ai_sessions_limit", value: "-1", limit_value: -1 },
            { code: "ai_context_length", value: "30", limit_value: 30 }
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
        billingPeriod: PlanBillingPeriod = "MONTHLY"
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
