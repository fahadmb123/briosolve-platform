import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import {
    updateSubscriptionPlanSchema,
    extendSubscriptionSchema,
    subscribeFreeSchema,
    createSubscriptionOrderSchema,
    verifySubscriptionPaymentSchema
} from "../validators/subscription.validator";
import { SubscriptionRouteDependencies } from "../types/subscription.route.dependencies";

export function buildSubscriptionRoute(controller: SubscriptionRouteDependencies): Router {
    const router = Router();

    router.get("/plans", controller.subscription.getPlans);
    router.get("/me", authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), controller.subscription.getMySubscription);
    router.get("/invoices", authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), controller.subscription.getInvoices);

    router.post("/subscribe-free", authMiddleware, requireRole(["CUSTOMER", "PROVIDER"]), validate(subscribeFreeSchema), controller.subscription.subscribeFree);
    router.post("/create-order", authMiddleware, requireRole(["CUSTOMER", "PROVIDER"]), validate(createSubscriptionOrderSchema), controller.subscription.createOrder);
    router.post("/verify-payment", authMiddleware, requireRole(["CUSTOMER", "PROVIDER"]), validate(verifySubscriptionPaymentSchema), controller.subscription.verifyPayment);

    router.get("/admin/plans", authMiddleware, requireRole(["ADMIN"]), controller.subscription.getPlans);
    router.put("/admin/plans/:id", authMiddleware, requireRole(["ADMIN"]), validate(updateSubscriptionPlanSchema), controller.subscription.updatePlan);

    router.get("/admin/subscribers", authMiddleware, requireRole(["ADMIN"]), controller.subscription.getSubscribers);
    router.patch("/admin/subscribers/:id/cancel", authMiddleware, requireRole(["ADMIN"]), controller.subscription.cancelSubscription);
    router.patch("/admin/subscribers/:id/extend", authMiddleware, requireRole(["ADMIN"]), validate(extendSubscriptionSchema), controller.subscription.extendSubscription);

    router.get("/admin/transactions", authMiddleware, requireRole(["ADMIN"]), controller.subscription.getTransactions);

    return router;
}
