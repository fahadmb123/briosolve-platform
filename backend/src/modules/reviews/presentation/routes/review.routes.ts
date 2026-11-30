import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { createReviewSchema, replyReviewSchema, moderateReviewSchema } from "../validators/review.validator";
import { ReviewRouteDependencies } from "../types/review.route.dependencies";
import { REVIEW_ROUTES } from "../constants/review.routes.constants";

export function buildReviewRoute(controller: ReviewRouteDependencies): Router {
  const router = Router();

  router.get(REVIEW_ROUTES.MY, authMiddleware, controller.review.getMyReviews)
  router.get(REVIEW_ROUTES.ADMIN, authMiddleware, requireRole(["ADMIN"]), controller.review.getAdminReviews)
  router.get(REVIEW_ROUTES.BY_BOOKING, authMiddleware, controller.review.getBookingReview)
  router.get(REVIEW_ROUTES.BY_PROVIDER, controller.review.getProviderReviews)

  router.post(REVIEW_ROUTES.ROOT, authMiddleware, requireRole(["CUSTOMER"]), validate(createReviewSchema), controller.review.createReview)
  router.post(REVIEW_ROUTES.REPLY, authMiddleware, requireRole(["PROVIDER"]), validate(replyReviewSchema), controller.review.replyToReview)

  router.patch(REVIEW_ROUTES.REPORT, authMiddleware, controller.review.reportReview)
  router.patch(REVIEW_ROUTES.MODERATE, authMiddleware, requireRole(["ADMIN"]), validate(moderateReviewSchema), controller.review.moderateReview)

  return router;
}
