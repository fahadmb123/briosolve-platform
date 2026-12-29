import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { createServiceRequestSchema } from "../schemas/create-service-request.schema";
import { updateServiceRequestSchema } from "../schemas/update-service-request.schema";
import { reopenServiceRequestSchema } from "../schemas/reopen-service-request.schema";
import { ServiceRequestRouteDependencies } from "../types/serviceRequest.route.dependencies";
import { SERVICE_REQUEST_ROUTES } from "../constants/serviceRequest.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";

export function buildServiceRequestRoute(controller: ServiceRequestRouteDependencies): Router {
    const router = Router();

    router.get(SERVICE_REQUEST_ROUTES.ROOT, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.serviceRequest.getMyServiceRequests);
    router.get(SERVICE_REQUEST_ROUTES.PROVIDER, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.serviceRequest.getProviderServiceRequests);
    router.post(SERVICE_REQUEST_ROUTES.ROOT, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), validate(createServiceRequestSchema), controller.serviceRequest.createServiceRequest);
    router.patch(SERVICE_REQUEST_ROUTES.CANCEL, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.serviceRequest.cancelServiceRequest)
    router.patch(SERVICE_REQUEST_ROUTES.REOPEN, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), validate(reopenServiceRequestSchema), controller.serviceRequest.reopenServiceRequest)

    router.put(SERVICE_REQUEST_ROUTES.BY_ID, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), validate(updateServiceRequestSchema), controller.serviceRequest.updateServiceRequest);

    return router;
}
