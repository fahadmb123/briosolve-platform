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

export function buildProviderRoute(controller: ProviderRouteDependencies): Router {
    const router = Router();

    router.get(PROVIDER_ROUTES.AVAILABILITY, authMiddleware, requireRole(["PROVIDER"]), controller.provider.getAvailability);
    router.get(PROVIDER_ROUTES.AVAILABILITY_OVERRIDES, authMiddleware, requireRole(["PROVIDER"]), controller.provider.getAvailabilityOverrides);

    router.post(PROVIDER_ROUTES.PRE_REGISTER, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: "provider-pre" }), validate(providerRegistrationSchema), controller.provider.preRegister);
    router.post(PROVIDER_ROUTES.REGISTER, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: "provider-reg" }), validate(completeProviderRegistrationSchema), controller.provider.register);
    router.post(PROVIDER_ROUTES.PROFILE_IMAGE, authMiddleware, requireRole(["PROVIDER"]), upload.single("image"), validateFile(imageFileSchema), controller.provider.uploadProfileImage);
    router.post(PROVIDER_ROUTES.AVAILABILITY, validate(setProviderAvailabilitySchema), authMiddleware, requireRole(["PROVIDER"]), controller.provider.setAvailability);
    router.post(PROVIDER_ROUTES.AVAILABILITY_OVERRIDES, validate(createAvailabilityOverrideSchema), authMiddleware, requireRole(["PROVIDER"]), controller.provider.createAvailabilityOverride);
    router.post(PROVIDER_ROUTES.BECOME_CUSTOMER_SEND_OTP, authMiddleware, requireRole(["PROVIDER"]), rateLimiter({ windowSeconds: 300, maxRequests: 3, prefix: "provider-otp" }), controller.provider.sendBecomeCustomerOtp);
    router.post(PROVIDER_ROUTES.BECOME_CUSTOMER, authMiddleware, requireRole(["PROVIDER"]), controller.provider.becomeCustomer);

    router.put(PROVIDER_ROUTES.AVAILABILITY, validate(setProviderAvailabilitySchema), authMiddleware, requireRole(["PROVIDER"]), controller.provider.setAvailability);
    router.patch(PROVIDER_ROUTES.PROFILE, validate(providerProfileSchema), authMiddleware, requireRole(["PROVIDER"]), controller.provider.updateProfile);
    router.delete(PROVIDER_ROUTES.PROFILE_IMAGE, authMiddleware, requireRole(["PROVIDER"]), controller.provider.deleteProfileImage);
    router.delete(PROVIDER_ROUTES.AVAILABILITY_OVERRIDE_BY_ID, authMiddleware, requireRole(["PROVIDER"]), controller.provider.deleteAvailabilityOverride);

    return router;
}
