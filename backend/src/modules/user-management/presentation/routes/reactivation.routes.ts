import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { ReactivationRouteDependencies } from "../types/reactivation.route.dependencies";
import { REACTIVATION_ROUTES } from "../constants/reactivation.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";

export function buildReactivationRoute(controller: ReactivationRouteDependencies): Router {
    const router = Router();

    router.get(REACTIVATION_ROUTES.ROOT, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.reactivation.getReactivations);
    router.post(REACTIVATION_ROUTES.SEND_OTP, controller.reactivation.sendOtp);
    router.post(REACTIVATION_ROUTES.REQUEST, controller.reactivation.requestReactivation);

    return router;
}
