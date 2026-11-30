import { PlanBillingPeriod, PlanTargetRole, PlanTier } from "../../../domain/entities/subscription-plan.entity";
import { SubscriptionFeatureResponseDto } from "./subscription-feature-response.dto";

export interface SubscriptionPlanResponseDto {
    id: string;
    name: string;
    tier: PlanTier;
    targetRole: PlanTargetRole;
    billingPeriod: PlanBillingPeriod;
    price: number;
    currency: string;
    description: string;
    isActive: boolean;
    features: SubscriptionFeatureResponseDto[];
}
