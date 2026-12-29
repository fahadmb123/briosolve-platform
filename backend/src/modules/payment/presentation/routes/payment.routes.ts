import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { rateLimiter } from "../../../../shared/middlewares/rate-limiter";
import { PaymentRouteDependencies } from "../types/payment.route.dependencies";
import { PAYMENT_ROUTES } from "../constants/payment.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildPaymentRoute(controller: PaymentRouteDependencies): Router {
    const router = Router();
    const paymentLimiter = rateLimiter({ windowSeconds: 60, maxRequests: 10, prefix: ROUTE_CONSTANTS.PAYMENT });

    router.post(PAYMENT_ROUTES.CREATE_ORDER, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), paymentLimiter, controller.payment.createOrder);
    router.post(PAYMENT_ROUTES.VERIFY_AND_ACCEPT, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), paymentLimiter, controller.payment.verifyAndAccept);
    router.post(PAYMENT_ROUTES.CREATE_BOOKING_ORDER, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), paymentLimiter, controller.payment.createBookingOrder);
    router.post(PAYMENT_ROUTES.VERIFY_BOOKING_PAYMENT, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), paymentLimiter, controller.payment.verifyBookingPayment);

    return router;
}
