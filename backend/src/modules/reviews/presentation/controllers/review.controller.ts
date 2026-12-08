import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreateReviewRequestDto } from "../../application/dtos/request/create-review.request.dto";
import { GetProviderReviewsRequestDto } from "../../application/dtos/request/get-provider-reviews.request.dto";
import { GetCustomerReviewsRequestDto } from "../../application/dtos/request/get-customer-reviews.request.dto";
import { ReplyReviewRequestDto } from "../../application/dtos/request/reply-review.request.dto";
import { GetAdminReviewsRequestDto } from "../../application/dtos/request/get-admin-reviews.request.dto";
import { ModerateReviewRequestDto } from "../../application/dtos/request/moderate-review.request.dto";
import { ReviewResponseDto } from "../../application/dtos/response/review-response.dto";
import { ProviderReviewsSummaryResponseDto } from "../../application/dtos/response/provider-reviews-summary-response.dto";
import { CustomerReviewsResponseDto } from "../../application/dtos/response/customer-reviews-response.dto";
import { AdminReviewsResponseDto } from "../../application/dtos/response/admin-reviews-response.dto";
import { STRING_LITERALS } from "../../../../shared/constants/http";
import { REVIEW_FILTERS } from "../../../../shared/constants/domain";

export class ReviewController extends BaseController {
  constructor(
    private readonly _createReviewUseCase: IUseCase<CreateReviewRequestDto, ReviewResponseDto>,
    private readonly _getProviderReviewsUseCase: IUseCase<GetProviderReviewsRequestDto, ProviderReviewsSummaryResponseDto>,
    private readonly _getCustomerReviewsUseCase: IUseCase<GetCustomerReviewsRequestDto, CustomerReviewsResponseDto>,
    private readonly _replyToReviewUseCase: IUseCase<ReplyReviewRequestDto, ReviewResponseDto>,
    private readonly _getAdminReviewsUseCase: IUseCase<GetAdminReviewsRequestDto, AdminReviewsResponseDto>,
    private readonly _moderateReviewUseCase: IUseCase<ModerateReviewRequestDto, ReviewResponseDto>,
    private readonly _getBookingReviewUseCase: IUseCase<{ bookingId: string }, ReviewResponseDto | null>
  ) {
    super();
  }

  createReview = async (req: Request, res: Response) => {
      const customerId = req.user?.userId;
      const { bookingId, rating, title, comment, aspectRatings } = req.body;

      const response = await this._createReviewUseCase.execute({
    customerId: customerId!,
    bookingId,
    rating: Number(rating),
    title,
    comment,
    aspectRatings
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.REVIEWS.REVIEW_SUBMITTED_SUCCESSFULLY, response, 201);
  };

  getProviderReviews = async (req: Request, res: Response) => {
      const providerId = String(req.params.providerId);
      const search = req.query.search ? String(req.query.search) : undefined;
      const rating = req.query.rating ? Number(req.query.rating) : undefined;
      const replied =
    req.query.replied === REVIEW_FILTERS.REPLIED || req.query.replied === REVIEW_FILTERS.UNREPLIED
      ? req.query.replied
      : undefined;
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 10;

      const response = await this._getProviderReviewsUseCase.execute({
    providerId,
    search,
    rating,
    replied,
    page,
    limit
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.REVIEWS.PROVIDER_REVIEWS_RETRIEVED_SUCCESSFULLY, response, 200);
  };

  getMyReviews = async (req: Request, res: Response) => {
      const customerId = req.user?.userId;
      const search = req.query.search ? String(req.query.search) : undefined;
      const rating = req.query.rating ? Number(req.query.rating) : undefined;
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 10;

      const response = await this._getCustomerReviewsUseCase.execute({
    customerId: customerId!,
    search,
    rating,
    page,
    limit
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.REVIEWS.CUSTOMER_REVIEWS_RETRIEVED_SUCCESSFULLY, response, 200);
  };

  replyToReview = async (req: Request, res: Response) => {
      const reviewId = String(req.params.id);
      const providerId = req.user?.userId;
      const { replyText } = req.body;

      const response = await this._replyToReviewUseCase.execute({
    reviewId,
    providerId: providerId!,
    replyText
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.REVIEWS.REPLY_POSTED_SUCCESSFULLY, response, 200);
  };

  getAdminReviews = async (req: Request, res: Response) => {
      const search = req.query.search ? String(req.query.search) : undefined;
      const rating = req.query.rating ? Number(req.query.rating) : undefined;
      const isReported = req.query.isReported !== undefined ? req.query.isReported === STRING_LITERALS.TRUE : undefined;
      const isHidden = req.query.isHidden !== undefined ? req.query.isHidden === STRING_LITERALS.TRUE : undefined;
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 20;

      const response = await this._getAdminReviewsUseCase.execute({
    search,
    rating,
    isReported,
    isHidden,
    page,
    limit
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.REVIEWS.ADMIN_REVIEWS_RETRIEVED_SUCCESSFULLY, response, 200);
  };

  moderateReview = async (req: Request, res: Response) => {
      const reviewId = String(req.params.id);
      const { isHidden, isReported } = req.body;

      const response = await this._moderateReviewUseCase.execute({
    reviewId,
    isHidden,
    isReported
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.REVIEWS.REVIEW_MODERATION_UPDATED_SUCCESSFULLY, response, 200);
  };

  reportReview = async (req: Request, res: Response) => {
      const reviewId = String(req.params.id);

      const response = await this._moderateReviewUseCase.execute({
    reviewId,
    isReported: true
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.REVIEWS.REVIEW_REPORTED_SUCCESSFULLY, response, 200);
  };

  getBookingReview = async (req: Request, res: Response) => {
      const bookingId = String(req.params.bookingId);
      const response = await this._getBookingReviewUseCase.execute({ bookingId });
      return this.sendSuccess(res, RESPONSE_MESSAGES.REVIEWS.BOOKING_REVIEW_RETRIEVED_SUCCESSFULLY, response, 200);
  };
}
