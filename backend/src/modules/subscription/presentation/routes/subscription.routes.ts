import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { SubscriptionRouteDependencies } from "../types/subscription.route.dependencies";

export function buildSubscriptionRoute(controller: SubscriptionRouteDependencies): Router {
    const router = Router();

    router.get("/plans", controller.subscription.getPlans);
    router.get("/admin/plans", authMiddleware, requireRole(["ADMIN"]), controller.subscription.getPlans);
    router.put("/admin/plans/:id", authMiddleware, requireRole(["ADMIN"]), controller.subscription.updatePlan);

    return router;
}
