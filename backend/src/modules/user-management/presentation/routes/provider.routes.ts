import { Router } from "express";
import validate from "../../../../shared/middlewares/validate-request";
import { rateLimiter } from "../../../../shared/middlewares/rate-limiter";
import { providerRegistrationSchema, providerProfileSchema } from "../../../auth/presentation/validators/registerProvider.schema";
import { completeProviderRegistrationSchema } from "../../../auth/presentation/validators/completeProviderRegistration.schema";
import { setProviderAvailabilitySchema, createAvailabilityOverrideSchema } from "../validators/availability";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { upload } from "../../../../shared/utils/multer";
import { validateFile } from "../../../../shared/middlewares/validate-file";
import { imageFileSchema } from "../../../../shared/validators/imageFile.schema";
import { ProviderRouteDependencies } from "../types/provider.route.dependencies";
import { PROVIDER_ROUTES } from "../constants/provider.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildProviderRoute(controller: ProviderRouteDependencies): Router {
    const router = Router();

    router.get(PROVIDER_ROUTES.AVAILABILITY, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.getAvailability);
    router.get(PROVIDER_ROUTES.AVAILABILITY_OVERRIDES, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.getAvailabilityOverrides);

    router.post(PROVIDER_ROUTES.PRE_REGISTER, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: ROUTE_CONSTANTS.PROVIDER_PRE }), validate(providerRegistrationSchema), controller.provider.preRegister);
    router.post(PROVIDER_ROUTES.REGISTER, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: ROUTE_CONSTANTS.PROVIDER_REG }), validate(completeProviderRegistrationSchema), controller.provider.register);
    router.post(PROVIDER_ROUTES.PROFILE_IMAGE, authMiddleware, requireRole([USER_ROLES.PROVIDER]), upload.single(ROUTE_CONSTANTS.IMAGE), validateFile(imageFileSchema), controller.provider.uploadProfileImage);
    router.post(PROVIDER_ROUTES.AVAILABILITY, validate(setProviderAvailabilitySchema), authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.setAvailability);
    router.post(PROVIDER_ROUTES.AVAILABILITY_OVERRIDES, validate(createAvailabilityOverrideSchema), authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.createAvailabilityOverride);
    router.post(PROVIDER_ROUTES.BECOME_CUSTOMER_SEND_OTP, authMiddleware, requireRole([USER_ROLES.PROVIDER]), rateLimiter({ windowSeconds: 300, maxRequests: 3, prefix: ROUTE_CONSTANTS.PROVIDER_OTP }), controller.provider.sendBecomeCustomerOtp);
    router.post(PROVIDER_ROUTES.BECOME_CUSTOMER, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.becomeCustomer);

    router.put(PROVIDER_ROUTES.AVAILABILITY, validate(setProviderAvailabilitySchema), authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.setAvailability);
    router.patch(PROVIDER_ROUTES.PROFILE, validate(providerProfileSchema), authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.updateProfile);
    router.delete(PROVIDER_ROUTES.PROFILE_IMAGE, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.deleteProfileImage);
    router.delete(PROVIDER_ROUTES.AVAILABILITY_OVERRIDE_BY_ID, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.provider.deleteAvailabilityOverride);

    return router;
}
