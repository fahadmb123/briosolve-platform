import { SubscriptionController } from "../../presentation/controllers/subscription.controller";
import {
    createGetSubscriptionPlansUseCase,
    createUpdateSubscriptionPlanUseCase
} from "./useCases";

export function createSubscriptionController(): SubscriptionController {
    const getSubscriptionPlansUseCase = createGetSubscriptionPlansUseCase();
    const updateSubscriptionPlanUseCase = createUpdateSubscriptionPlanUseCase();

    return new SubscriptionController(
        getSubscriptionPlansUseCase,
        updateSubscriptionPlanUseCase
    );
}
