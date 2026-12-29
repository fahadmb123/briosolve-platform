import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { BookingRouteDependencies } from "../types/booking.route.dependencies";
import { BOOKING_ROUTES } from "../constants/booking.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";

export function buildBookingRoute(controller: BookingRouteDependencies): Router {
    const router = Router();

    router.get(BOOKING_ROUTES.ADMIN_BOOKINGS, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.booking.getAdminBookings);
    router.patch(BOOKING_ROUTES.ADMIN_UPDATE_STATUS, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.booking.adminUpdateStatus);
    router.get(BOOKING_ROUTES.CUSTOMER_BOOKINGS, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.booking.getCustomerBookings);
    router.get(BOOKING_ROUTES.PROVIDER_BOOKINGS, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.booking.getProviderBookings);
    router.get(BOOKING_ROUTES.BOOKING_BY_ID, authMiddleware, controller.booking.getById);
    router.patch(BOOKING_ROUTES.UPDATE_STATUS, authMiddleware, requireRole([USER_ROLES.PROVIDER, USER_ROLES.CUSTOMER]), controller.booking.updateStatus);
    router.post(BOOKING_ROUTES.MISMATCH_REPORT, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.booking.reportMismatch);
    router.post(BOOKING_ROUTES.MISMATCH_RESOLVE, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.booking.resolveMismatch);

    return router;
}
