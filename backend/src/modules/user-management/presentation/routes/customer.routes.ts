import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { customerRegistrationSchema, profileSchema } from "../../../auth/presentation/validators/registerCustomer.schema";
import validate from "../../../../shared/middlewares/validate-request";
import { rateLimiter } from "../../../../shared/middlewares/rate-limiter";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { upload } from "../../../../shared/utils/multer";
import { validateFile } from "../../../../shared/middlewares/validate-file";
import { imageFileSchema } from "../../../../shared/validators/imageFile.schema";
import { CustomerRouteDependencies } from "../types/customer.route.dependencies";
import { CUSTOMER_ROUTES } from "../constants/customer.routes.constants";

export function buildCustomerRoute(controller: CustomerRouteDependencies): Router {
    const router = Router();

    router.get(CUSTOMER_ROUTES.PROVIDER_BY_ID, authMiddleware, requireRole(["CUSTOMER"]), controller.customer.getProviderPublicProfile);
    router.get(CUSTOMER_ROUTES.NEARBY_PROVIDERS, authMiddleware, requireRole(["CUSTOMER"]), controller.customer.getNearbyProviders);

    router.post(CUSTOMER_ROUTES.REGISTER, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: "customer-reg" }), validate(customerRegistrationSchema), controller.customer.register);
    router.post(CUSTOMER_ROUTES.PROFILE_IMAGE, authMiddleware, requireRole(["CUSTOMER"]), upload.single("image"), validateFile(imageFileSchema), controller.customer.uploadProfileImage);
    router.post(CUSTOMER_ROUTES.BECOME_PROVIDER_SEND_OTP, authMiddleware, requireRole(["CUSTOMER"]), rateLimiter({ windowSeconds: 300, maxRequests: 3, prefix: "customer-otp" }), controller.customer.sendBecomeProviderOtp);
    router.post(CUSTOMER_ROUTES.BECOME_PROVIDER, authMiddleware, requireRole(["CUSTOMER"]), controller.customer.becomeProvider);

    router.patch(CUSTOMER_ROUTES.PROFILE, validate(profileSchema), authMiddleware, requireRole(["CUSTOMER"]), controller.customer.updateProfile);
    router.delete(CUSTOMER_ROUTES.PROFILE_IMAGE, authMiddleware, requireRole(["CUSTOMER"]), controller.customer.deleteProfileImage);

    return router;
}
