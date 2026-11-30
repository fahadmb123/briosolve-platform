import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { ProviderServiceDependencies } from "../types/providerService.route.dependencies";
import { PROVIDER_SERVICE_ROUTES } from "../constants/providerService.routes.constants";

export function buildProviderServiceRoute(controller:ProviderServiceDependencies):Router{
    const router = Router()

    router.get(PROVIDER_SERVICE_ROUTES.ROOT, authMiddleware, requireRole(["PROVIDER"]), controller.providerService.getProviderServices);
    router.post(PROVIDER_SERVICE_ROUTES.ROOT, authMiddleware, requireRole(["PROVIDER"]), controller.providerService.addProviderServices);
    router.delete(PROVIDER_SERVICE_ROUTES.BY_ID, authMiddleware, requireRole(["PROVIDER"]), controller.providerService.deleteProviderService);
    router.delete(PROVIDER_SERVICE_ROUTES.CATEGORY_BY_ID, authMiddleware, requireRole(["PROVIDER"]), controller.providerService.deleteProviderCategory);

    return router
}