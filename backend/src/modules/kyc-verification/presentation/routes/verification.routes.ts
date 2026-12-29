import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { upload } from "../../../../shared/utils/multer";
import validate from "../../../../shared/middlewares/validate-request";
import { uploadVerificationSchema } from "../schemas/uploadVerification.schema";
import { VerificationRouteDependencies } from "../types/verification.route.dependencies";
import { VERIFICATION_ROUTES } from "../constants/verification.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildVerificationRoute(controller: VerificationRouteDependencies): Router {
    const router = Router();

    router.get(VERIFICATION_ROUTES.ADMIN, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.verification.getAdminVerifications);
    
    router.get(VERIFICATION_ROUTES.ROOT, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.verification.getProviderVerifications);
    router.post(VERIFICATION_ROUTES.ROOT, authMiddleware, requireRole([USER_ROLES.PROVIDER]), upload.array(ROUTE_CONSTANTS.FILES), validate(uploadVerificationSchema), controller.verification.uploadVerification);
    router.patch(VERIFICATION_ROUTES.BY_ID, authMiddleware, requireRole([USER_ROLES.PROVIDER]), upload.array(ROUTE_CONSTANTS.FILES), controller.verification.updateVerification);
    router.delete(VERIFICATION_ROUTES.BY_ID, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.verification.deleteVerification);

    router.patch(VERIFICATION_ROUTES.ADMIN_STATUS, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.verification.updateKycStatus);

    return router;
}
