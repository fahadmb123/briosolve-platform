import { SubscriptionController } from "../../presentation/controllers/subscription.controller";
import {
    createGetSubscriptionPlansUseCase,
    createUpdateSubscriptionPlanUseCase,
    createGetSubscribersUseCase,
    createCancelSubscriptionUseCase,
    createExtendSubscriptionPeriodUseCase,
    createGetSubscriptionTransactionsUseCase
} from "./useCases";

export function createSubscriptionController(): SubscriptionController {
    const getSubscriptionPlansUseCase = createGetSubscriptionPlansUseCase();
    const updateSubscriptionPlanUseCase = createUpdateSubscriptionPlanUseCase();
    const getSubscribersUseCase = createGetSubscribersUseCase();
    const cancelSubscriptionUseCase = createCancelSubscriptionUseCase();
    const extendSubscriptionPeriodUseCase = createExtendSubscriptionPeriodUseCase();
    const getSubscriptionTransactionsUseCase = createGetSubscriptionTransactionsUseCase();

    return new SubscriptionController(
        getSubscriptionPlansUseCase,
        updateSubscriptionPlanUseCase,
        getSubscribersUseCase,
        cancelSubscriptionUseCase,
        extendSubscriptionPeriodUseCase,
        getSubscriptionTransactionsUseCase
    );
}
