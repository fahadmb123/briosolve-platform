import { db } from "../../../../shared/database/client";
import { ISubscriptionPlanRepository } from "../../domain/repositories/ISubscriptionPlanRepository";
import { PlanBillingPeriod, PlanTargetRole, PlanTier, SubscriptionPlan } from "../../domain/entities/subscription-plan.entity";
import { SubscriptionPlanFeature } from "../../domain/entities/subscription-plan-feature.entity";
import { SubscriptionFeature } from "../../domain/entities/subscription-feature.entity";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";

export class PrismaSubscriptionPlanRepository implements ISubscriptionPlanRepository {
    private async _buildPlansWithFeatures(plansRows: any[]): Promise<SubscriptionPlan[]> {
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

    async findAllActive(targetRole?: PlanTargetRole): Promise<SubscriptionPlan[]> {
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
}
