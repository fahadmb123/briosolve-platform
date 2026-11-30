import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { PaymentRouteDependencies } from "../types/payment.route.dependencies";
import { PAYMENT_ROUTES } from "../constants/payment.routes.constants";

export function buildPaymentRoute(controller: PaymentRouteDependencies): Router {
    const router = Router();

    router.post(PAYMENT_ROUTES.CREATE_ORDER, authMiddleware, requireRole(["CUSTOMER"]), controller.payment.createOrder);
    router.post(PAYMENT_ROUTES.VERIFY_AND_ACCEPT, authMiddleware, requireRole(["CUSTOMER"]), controller.payment.verifyAndAccept);
    router.post(PAYMENT_ROUTES.CREATE_BOOKING_ORDER, authMiddleware, requireRole(["CUSTOMER"]), controller.payment.createBookingOrder);
    router.post(PAYMENT_ROUTES.VERIFY_BOOKING_PAYMENT, authMiddleware, requireRole(["CUSTOMER"]), controller.payment.verifyBookingPayment);

    return router;
}
