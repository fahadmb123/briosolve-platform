import { Router } from "express";
import validate from "../../../../shared/middlewares/validate-request";
import { rateLimiter } from "../../../../shared/middlewares/rate-limiter";
import { otpSchema } from "../validators/registerCustomer.schema";
import { emailSchema, loginSchema, resetPasswordSchema, phoneSchema, updatePasswordSchema } from "../validators/auth.schema";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { AuthRouteDependencies } from "../types/auth-route-dependencies";
import { AUTH_ROUTES } from "../constants/auth.routes.constants";

export function buildAuthRoute(controller: AuthRouteDependencies): Router {
    const router = Router();
    
    router.post(AUTH_ROUTES.REFRESH, controller.auth.refresh);
    router.post(AUTH_ROUTES.LOGOUT, controller.auth.logout);
    router.get(AUTH_ROUTES.LOGOUT, controller.auth.logout);
    router.get(AUTH_ROUTES.OTP_STATUS, controller.otpVarification.getStatus);
    router.get(AUTH_ROUTES.ME, authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), controller.auth.getMe);

    router.post(AUTH_ROUTES.LOGIN, rateLimiter({ windowSeconds: 60, maxRequests: 5, prefix: "login" }), validate(loginSchema), controller.auth.login);
    router.post(AUTH_ROUTES.EMAIL_VERIFY, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: "email-verify" }), validate(emailSchema), controller.auth.emailVerify);
    router.post(AUTH_ROUTES.RESET_PASSWORD, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: "reset-password" }), validate(resetPasswordSchema), controller.security.resetPassword);
    router.post(AUTH_ROUTES.OTP_VERIFY, rateLimiter({ windowSeconds: 60, maxRequests: 10, prefix: "otp-verify" }), validate(otpSchema), controller.otpVarification.validate);
    router.post(AUTH_ROUTES.RESEND_OTP, rateLimiter({ windowSeconds: 300, maxRequests: 3, prefix: "resend-otp" }), controller.otpVarification.resend);

    router.patch(AUTH_ROUTES.UPDATE_EMAIL, authMiddleware, requireRole(["CUSTOMER", "PROVIDER"]), validate(emailSchema), controller.auth.emailVerify);
    router.patch(AUTH_ROUTES.UPDATE_PASSWORD, authMiddleware, requireRole(["CUSTOMER", "PROVIDER"]), validate(updatePasswordSchema), controller.security.updatePassword);
    router.patch(AUTH_ROUTES.PHONE, authMiddleware, requireRole(["CUSTOMER", "PROVIDER"]), validate(phoneSchema), controller.security.updatePhone);

    router.delete(AUTH_ROUTES.PHONE, authMiddleware, requireRole(["CUSTOMER", "PROVIDER"]), controller.security.deletePhone);

    return router;
}
