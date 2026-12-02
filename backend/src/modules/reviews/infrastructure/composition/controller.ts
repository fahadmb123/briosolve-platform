import { ReviewController } from "../../presentation/controllers/review.controller";
import { CreateReviewUseCase } from "../../application/use-cases/management/createReview.useCase";
import { GetProviderReviewsUseCase } from "../../application/use-cases/management/getProviderReviews.useCase";
import { GetCustomerReviewsUseCase } from "../../application/use-cases/management/getCustomerReviews.useCase";
import { ReplyToReviewUseCase } from "../../application/use-cases/moderation/replyToReview.useCase";
import { GetAdminReviewsUseCase } from "../../application/use-cases/moderation/getAdminReviews.useCase";
import { ModerateReviewUseCase } from "../../application/use-cases/moderation/moderateReview.useCase";
import { GetBookingReviewUseCase } from "../../application/use-cases/management/getBookingReview.useCase";

export function createReviewController(
  createReviewUC: CreateReviewUseCase,
  getProviderReviewsUC: GetProviderReviewsUseCase,
  getCustomerReviewsUC: GetCustomerReviewsUseCase,
  replyToReviewUC: ReplyToReviewUseCase,
  getAdminReviewsUC: GetAdminReviewsUseCase,
  moderateReviewUC: ModerateReviewUseCase,
  getBookingReviewUC: GetBookingReviewUseCase
): ReviewController {
  return new ReviewController(
    createReviewUC,
    getProviderReviewsUC,
    getCustomerReviewsUC,
    replyToReviewUC,
    getAdminReviewsUC,
    moderateReviewUC,
    getBookingReviewUC
  );
}
