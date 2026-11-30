import { PlanTargetRole } from "../../../domain/entities/subscription-plan.entity";

export interface GetSubscriptionPlansDto {
    targetRole?: PlanTargetRole;
    activeOnly?: boolean;
}
