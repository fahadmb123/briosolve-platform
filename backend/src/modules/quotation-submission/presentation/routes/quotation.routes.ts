import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { submitQuotationSchema } from "../schemas/submit-quotation.schema";
import { updateQuotationSchema } from "../schemas/update-quotation.schema";
import { QuotationRouteDependencies } from "../types/quotation.route.dependencies";
import { QUOTATION_ROUTES } from "../constants/quotation.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";

export function buildQuotationRoute(controller: QuotationRouteDependencies): Router {
    const router = Router();

    router.get(QUOTATION_ROUTES.MY, authMiddleware, requireRole([USER_ROLES.PROVIDER]), controller.quotation.getMyQuotations);
    router.get(QUOTATION_ROUTES.BY_SERVICE_REQUEST, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), controller.quotation.getRequestQuotations);
    
    router.post(QUOTATION_ROUTES.ROOT, authMiddleware, requireRole([USER_ROLES.PROVIDER]), validate(submitQuotationSchema), controller.quotation.submitQuotation);
    router.patch(QUOTATION_ROUTES.ACCEPT, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.quotation.acceptQuotation);
    router.patch(QUOTATION_ROUTES.REJECT, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), controller.quotation.rejectQuotation);
    router.put(QUOTATION_ROUTES.BY_ID, authMiddleware, requireRole([USER_ROLES.PROVIDER]), validate(updateQuotationSchema), controller.quotation.updateQuotation);

    return router;
}
