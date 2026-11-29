import { buildSubscriptionRoute } from "../../presentation/routes/subscription.routes";
import { createSubscriptionController } from "./controller";

export function createSubscriptionRoutes() {
    const subscriptionController = createSubscriptionController();
    return buildSubscriptionRoute({
        subscription: subscriptionController
    });
}

export * from "./repositories";
export * from "./useCases";
export * from "./controller";
