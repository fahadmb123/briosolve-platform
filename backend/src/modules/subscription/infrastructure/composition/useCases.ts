import { subscriptionPlanRepository } from "./repositories";
import { GetSubscriptionPlansUseCase } from "../../application/use-cases/getSubscriptionPlans.useCase";
import { UpdateSubscriptionPlanUseCase } from "../../application/use-cases/updateSubscriptionPlan.useCase";

export function createGetSubscriptionPlansUseCase(): GetSubscriptionPlansUseCase {
    return new GetSubscriptionPlansUseCase(subscriptionPlanRepository);
}

export function createUpdateSubscriptionPlanUseCase(): UpdateSubscriptionPlanUseCase {
    return new UpdateSubscriptionPlanUseCase(subscriptionPlanRepository);
}
