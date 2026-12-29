import { Router } from "express";
import validate from "../../../../shared/middlewares/validate-request";
import { rateLimiter } from "../../../../shared/middlewares/rate-limiter";
import { otpSchema } from "../validators/registerCustomer.schema";
import { emailSchema, loginSchema, resetPasswordSchema, phoneSchema, updatePasswordSchema } from "../validators/auth.schema";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { AuthRouteDependencies } from "../types/auth-route-dependencies";
import { AUTH_ROUTES } from "../constants/auth.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildAuthRoute(controller: AuthRouteDependencies): Router {
    const router = Router();
    
    router.get(AUTH_ROUTES.LOGOUT, controller.auth.logout);
    router.get(AUTH_ROUTES.OTP_STATUS, controller.otpVarification.getStatus);
    router.get(AUTH_ROUTES.ME, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), controller.auth.getMe);

    router.post(AUTH_ROUTES.LOGOUT, controller.auth.logout)
    router.post(AUTH_ROUTES.REFRESH, controller.auth.refresh);
    router.post(AUTH_ROUTES.LOGIN, rateLimiter({ windowSeconds: 60, maxRequests: 5, prefix: ROUTE_CONSTANTS.LOGIN }), validate(loginSchema), controller.auth.login);
    router.post(AUTH_ROUTES.EMAIL_VERIFY, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: ROUTE_CONSTANTS.EMAIL_VERIFY }), validate(emailSchema), controller.auth.emailVerify);
    router.post(AUTH_ROUTES.RESET_PASSWORD, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: ROUTE_CONSTANTS.RESET_PASSWORD }), validate(resetPasswordSchema), controller.security.resetPassword);
    router.post(AUTH_ROUTES.OTP_VERIFY, rateLimiter({ windowSeconds: 60, maxRequests: 10, prefix: ROUTE_CONSTANTS.OTP_VERIFY }), validate(otpSchema), controller.otpVarification.validate);
    router.post(AUTH_ROUTES.RESEND_OTP, rateLimiter({ windowSeconds: 300, maxRequests: 3, prefix: ROUTE_CONSTANTS.RESEND_OTP }), controller.otpVarification.resend);

    router.patch(AUTH_ROUTES.UPDATE_EMAIL, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), validate(emailSchema), controller.auth.emailVerify);
    router.patch(AUTH_ROUTES.UPDATE_PASSWORD, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), validate(updatePasswordSchema), controller.security.updatePassword);
    router.patch(AUTH_ROUTES.PHONE, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), validate(phoneSchema), controller.security.updatePhone);

    router.delete(AUTH_ROUTES.PHONE, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), controller.security.deletePhone);

    return router;
}
