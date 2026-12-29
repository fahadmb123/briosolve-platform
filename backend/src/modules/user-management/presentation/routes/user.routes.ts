import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { addressSchema } from "../validators/address";
import { UserRouteDependencies } from "../types/user.route.dependencies";
import { USER_ROUTES } from "../constants/user.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";

export function buildUserRoute(controller: UserRouteDependencies): Router {
    const router = Router();

    router.get(USER_ROUTES.CUSTOMERS, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.customer.getCustomers);
    router.get(USER_ROUTES.PROVIDERS, authMiddleware, requireRole([USER_ROLES.ADMIN, USER_ROLES.CUSTOMER]), controller.provider.getProviders);
    router.get(USER_ROUTES.PROFILE, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), controller.user.getProfile);
    router.get(USER_ROUTES.ADDRESS, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), controller.address.getAddresses);
    router.post(USER_ROUTES.ADDRESS, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), validate(addressSchema), controller.address.addAddress);
    router.patch(USER_ROUTES.ADDRESS_BY_ID, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), validate(addressSchema), controller.address.editAddress);
    router.patch(USER_ROUTES.ADDRESS_DEFAULT, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), controller.address.setDefault);
    router.patch(USER_ROUTES.STATUS_BY_ID, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.user.updateUserStatus);
    router.delete(USER_ROUTES.ADDRESS_BY_ID, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER]), controller.address.delete);

    return router;
}