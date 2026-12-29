import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { upload } from "../../../../shared/utils/multer";
import validate from "../../../../shared/middlewares/validate-request";
import { createCategorySchema } from "../schemas/create-category.schema";
import { CategoryRouteDependencies } from "../types/category.route.dependencies";
import { CATEGORY_ROUTES } from "../constants/category.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildCategoryRoute(controller:CategoryRouteDependencies):Router{
    const router = Router()

    router.get(CATEGORY_ROUTES.ROOT,controller.category.getCategories)
    router.post(CATEGORY_ROUTES.ROOT,authMiddleware,requireRole([USER_ROLES.ADMIN]),upload.single(ROUTE_CONSTANTS.IMAGE),validate(createCategorySchema),controller.category.addCategory)
    router.patch(CATEGORY_ROUTES.BY_ID,authMiddleware,requireRole([USER_ROLES.ADMIN]),upload.single(ROUTE_CONSTANTS.IMAGE),validate(createCategorySchema),controller.category.updateCategory)
    router.delete(CATEGORY_ROUTES.BY_ID,authMiddleware,requireRole([USER_ROLES.ADMIN]),controller.category.deleteCategory)

    return router
}