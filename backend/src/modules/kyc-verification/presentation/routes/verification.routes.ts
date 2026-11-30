import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { upload } from "../../../../shared/utils/multer";
import validate from "../../../../shared/middlewares/validate-request";
import { uploadVerificationSchema } from "../schemas/uploadVerification.schema";
import { VerificationRouteDependencies } from "../types/verification.route.dependencies";
import { VERIFICATION_ROUTES } from "../constants/verification.routes.constants";

export function buildVerificationRoute(controller: VerificationRouteDependencies): Router {
    const router = Router();

    router.get(VERIFICATION_ROUTES.ADMIN, authMiddleware, requireRole(["ADMIN"]), controller.verification.getAdminVerifications);
    
    router.get(VERIFICATION_ROUTES.ROOT, authMiddleware, requireRole(["PROVIDER"]), controller.verification.getProviderVerifications);
    router.post(VERIFICATION_ROUTES.ROOT, authMiddleware, requireRole(["PROVIDER"]), upload.array("files"), validate(uploadVerificationSchema), controller.verification.uploadVerification);
    router.patch(VERIFICATION_ROUTES.BY_ID, authMiddleware, requireRole(["PROVIDER"]), upload.array("files"), controller.verification.updateVerification);
    router.delete(VERIFICATION_ROUTES.BY_ID, authMiddleware, requireRole(["PROVIDER"]), controller.verification.deleteVerification);

    router.patch(VERIFICATION_ROUTES.ADMIN_STATUS, authMiddleware, requireRole(["ADMIN"]), controller.verification.updateKycStatus);

    return router;
}
