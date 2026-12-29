import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { rateLimiter } from "../../../../shared/middlewares/rate-limiter";
import validate from "../../../../shared/middlewares/validate-request";
import {
    updateSubscriptionPlanSchema,
    extendSubscriptionSchema,
    subscribeFreeSchema,
    createSubscriptionOrderSchema,
    verifySubscriptionPaymentSchema
} from "../validators/subscription.validator";
import { SubscriptionRouteDependencies } from "../types/subscription.route.dependencies";
import { SUBSCRIPTION_ROUTES } from "../constants/subscription.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildSubscriptionRoute(controller: SubscriptionRouteDependencies): Router {
    const router = Router();

    router.get(SUBSCRIPTION_ROUTES.PLANS, controller.subscription.getPlans);
    router.get(SUBSCRIPTION_ROUTES.ME, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), controller.subscription.getMySubscription);
    router.get(SUBSCRIPTION_ROUTES.INVOICES, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), controller.subscription.getInvoices);

    router.post(SUBSCRIPTION_ROUTES.SUBSCRIBE_FREE, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), rateLimiter({ windowSeconds: 60, maxRequests: 10, prefix: ROUTE_CONSTANTS.SUB_FREE }), validate(subscribeFreeSchema), controller.subscription.subscribeFree);
    router.post(SUBSCRIPTION_ROUTES.CREATE_ORDER, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), rateLimiter({ windowSeconds: 60, maxRequests: 10, prefix: ROUTE_CONSTANTS.SUB_ORDER }), validate(createSubscriptionOrderSchema), controller.subscription.createOrder);
    router.post(SUBSCRIPTION_ROUTES.VERIFY_PAYMENT, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), rateLimiter({ windowSeconds: 60, maxRequests: 10, prefix: ROUTE_CONSTANTS.SUB_VERIFY }), validate(verifySubscriptionPaymentSchema), controller.subscription.verifyPayment);

    router.get(SUBSCRIPTION_ROUTES.ADMIN_PLANS, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.subscription.getPlans);
    router.put(SUBSCRIPTION_ROUTES.ADMIN_PLAN_BY_ID, authMiddleware, requireRole([USER_ROLES.ADMIN]), validate(updateSubscriptionPlanSchema), controller.subscription.updatePlan);

    router.get(SUBSCRIPTION_ROUTES.ADMIN_SUBSCRIBERS, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.subscription.getSubscribers);
    router.patch(SUBSCRIPTION_ROUTES.ADMIN_SUBSCRIBER_CANCEL, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.subscription.cancelSubscription);
    router.patch(SUBSCRIPTION_ROUTES.ADMIN_SUBSCRIBER_EXTEND, authMiddleware, requireRole([USER_ROLES.ADMIN]), validate(extendSubscriptionSchema), controller.subscription.extendSubscription);

    router.get(SUBSCRIPTION_ROUTES.ADMIN_TRANSACTIONS, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.subscription.getTransactions);

    return router;
}
