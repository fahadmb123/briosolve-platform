import { subscriptionPlanRepository, userSubscriptionRepository, subscriptionPaymentRepository } from "./repositories";
import { GetSubscriptionPlansUseCase } from "../../application/use-cases/getSubscriptionPlans.useCase";
import { UpdateSubscriptionPlanUseCase } from "../../application/use-cases/updateSubscriptionPlan.useCase";
import { GetSubscribersUseCase } from "../../application/use-cases/getSubscribers.useCase";
import { CancelSubscriptionUseCase } from "../../application/use-cases/cancelSubscription.useCase";
import { ExtendSubscriptionPeriodUseCase } from "../../application/use-cases/extendSubscriptionPeriod.useCase";
import { GetSubscriptionTransactionsUseCase } from "../../application/use-cases/getSubscriptionTransactions.useCase";

export function createGetSubscriptionPlansUseCase(): GetSubscriptionPlansUseCase {
    return new GetSubscriptionPlansUseCase(subscriptionPlanRepository);
}

export function createUpdateSubscriptionPlanUseCase(): UpdateSubscriptionPlanUseCase {
    return new UpdateSubscriptionPlanUseCase(subscriptionPlanRepository);
}

export function createGetSubscribersUseCase(): GetSubscribersUseCase {
    return new GetSubscribersUseCase(userSubscriptionRepository);
}

export function createCancelSubscriptionUseCase(): CancelSubscriptionUseCase {
    return new CancelSubscriptionUseCase(userSubscriptionRepository);
}

export function createExtendSubscriptionPeriodUseCase(): ExtendSubscriptionPeriodUseCase {
    return new ExtendSubscriptionPeriodUseCase(userSubscriptionRepository);
}

export function createGetSubscriptionTransactionsUseCase(): GetSubscriptionTransactionsUseCase {
    return new GetSubscriptionTransactionsUseCase(subscriptionPaymentRepository);
}
