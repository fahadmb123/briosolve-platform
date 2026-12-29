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
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildCustomerRoute(controller: CustomerRouteDependencies): Router {
    const router = Router();

    router.get(CUSTOMER_ROUTES.PROVIDER_BY_ID, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.customer.getProviderPublicProfile);
    router.get(CUSTOMER_ROUTES.NEARBY_PROVIDERS, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.customer.getNearbyProviders);

    router.post(CUSTOMER_ROUTES.REGISTER, rateLimiter({ windowSeconds: 300, maxRequests: 5, prefix: ROUTE_CONSTANTS.CUSTOMER_REG }), validate(customerRegistrationSchema), controller.customer.register);
    router.post(CUSTOMER_ROUTES.PROFILE_IMAGE, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), upload.single(ROUTE_CONSTANTS.IMAGE), validateFile(imageFileSchema), controller.customer.uploadProfileImage);
    router.post(CUSTOMER_ROUTES.BECOME_PROVIDER_SEND_OTP, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), rateLimiter({ windowSeconds: 300, maxRequests: 3, prefix: ROUTE_CONSTANTS.CUSTOMER_OTP }), controller.customer.sendBecomeProviderOtp);
    router.post(CUSTOMER_ROUTES.BECOME_PROVIDER, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.customer.becomeProvider);

    router.patch(CUSTOMER_ROUTES.PROFILE, validate(profileSchema), authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.customer.updateProfile);
    router.delete(CUSTOMER_ROUTES.PROFILE_IMAGE, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.customer.deleteProfileImage);

    return router;
}
