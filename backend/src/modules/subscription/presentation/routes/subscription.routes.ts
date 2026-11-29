import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { SubscriptionRouteDependencies } from "../types/subscription.route.dependencies";

export function buildSubscriptionRoute(controller: SubscriptionRouteDependencies): Router {
    const router = Router();

    router.get("/plans", controller.subscription.getPlans);
    router.get("/admin/plans", authMiddleware, requireRole(["ADMIN"]), controller.subscription.getPlans);
    router.put("/admin/plans/:id", authMiddleware, requireRole(["ADMIN"]), controller.subscription.updatePlan);

    router.get("/admin/subscribers", authMiddleware, requireRole(["ADMIN"]), controller.subscription.getSubscribers);
    router.patch("/admin/subscribers/:id/cancel", authMiddleware, requireRole(["ADMIN"]), controller.subscription.cancelSubscription);
    router.patch("/admin/subscribers/:id/extend", authMiddleware, requireRole(["ADMIN"]), controller.subscription.extendSubscription);

    router.get("/admin/transactions", authMiddleware, requireRole(["ADMIN"]), controller.subscription.getTransactions);

    return router;
}
