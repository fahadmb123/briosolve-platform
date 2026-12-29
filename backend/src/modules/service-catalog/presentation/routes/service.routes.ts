import { Router } from "express";
import { upload } from "../../../../shared/utils/multer";
import validate from "../../../../shared/middlewares/validate-request";
import { createServiceSchema } from "../schemas/create-service.schema";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { ServiceRouteDependencies } from "../types/service.route.dependencies";
import { SERVICE_ROUTES } from "../constants/service.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildServiceRoute(controller:ServiceRouteDependencies):Router{
    const router = Router()

    router.get(SERVICE_ROUTES.ROOT, authMiddleware, requireRole([USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.CUSTOMER]), controller.service.getServices)
    router.post(SERVICE_ROUTES.ROOT, authMiddleware, requireRole([USER_ROLES.ADMIN]), upload.single(ROUTE_CONSTANTS.IMAGE), validate(createServiceSchema), controller.service.addService)
    router.patch(SERVICE_ROUTES.BY_ID, authMiddleware, requireRole([USER_ROLES.ADMIN]), upload.single(ROUTE_CONSTANTS.IMAGE), validate(createServiceSchema), controller.service.updateService)
    router.delete(SERVICE_ROUTES.BY_ID, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.service.deleteService)

    return router
}