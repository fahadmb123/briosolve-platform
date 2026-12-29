import { randomUUID } from "crypto";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IReviewRepository } from "../../../domain/repositories/IReview.repository";
import { CreateReviewRequestDto } from "../../dtos/request/create-review.request.dto";
import { ReviewResponseDto } from "../../dtos/response/review-response.dto";
import { ReviewMapper } from "../../mappers/review.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class CreateReviewUseCase implements IUseCase<CreateReviewRequestDto, ReviewResponseDto> {
  constructor(
    private readonly _reviewRepo: IReviewRepository,
    private readonly _notificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
  ) {}

  async execute(input: CreateReviewRequestDto): Promise<ReviewResponseDto> {
    if (!input.bookingId) {
      throw new ApplicationError(ERROR_CODES.MISSING_BOOKING_ID, ERROR_MESSAGES.REVIEWS.BOOKING_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
    }
    if (!input.rating || input.rating < 1 || input.rating > 5) {
      throw new ApplicationError(ERROR_CODES.INVALID_RATING, ERROR_MESSAGES.REVIEWS.RATING_MUST_BE_AN_INTEGER_BETWEEN_1_AND_5, ERROR_KINDS.VALIDATION);
    }
    if (!input.comment || !input.comment.trim()) {
      throw new ApplicationError(ERROR_CODES.MISSING_COMMENT, ERROR_MESSAGES.REVIEWS.REVIEW_COMMENT_CANNOT_BE_EMPTY, ERROR_KINDS.VALIDATION);
    }

    const booking = await this._reviewRepo.findBookingEligibility(input.bookingId);
    if (!booking) {
      throw new ApplicationError(ERROR_CODES.BOOKING_NOT_FOUND, ERROR_MESSAGES.REVIEWS.ASSOCIATED_BOOKING_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
    }

    if (booking.customerId !== input.customerId) {
      throw new ApplicationError(ERROR_CODES.FORBIDDEN_REVIEW, ERROR_MESSAGES.REVIEWS.YOU_CAN_ONLY_REVIEW_BOOKINGS_MADE_BY_YOUR_ACCOUN, ERROR_KINDS.AUTHORIZATION);
    }

    if (booking.status !== APPLICATION_CONSTANTS.REVIEWS.COMPLETED) {
      throw new ApplicationError(ERROR_CODES.BOOKING_NOT_COMPLETED, ERROR_MESSAGES.REVIEWS.ONLY_COMPLETED_BOOKINGS_CAN_BE_REVIEWED, ERROR_KINDS.PRECONDITION);
    }

    const existingReview = await this._reviewRepo.findByBookingId(input.bookingId);
    if (existingReview) {
      throw new ApplicationError(ERROR_CODES.REVIEW_ALREADY_EXISTS, ERROR_MESSAGES.REVIEWS.A_REVIEW_HAS_ALREADY_BEEN_SUBMITTED_FOR_THIS_BOO, ERROR_KINDS.CONFLICT);
    }

    const reviewId = randomUUID();
    const createdReview = await this._reviewRepo.createReview({
      id: reviewId,
      bookingId: input.bookingId,
      customerId: input.customerId,
      providerId: booking.providerId,
      rating: Math.floor(input.rating),
      title: input.title ? input.title.trim() : null,
      comment: input.comment.trim(),
      aspectRatings: input.aspectRatings || null
    });

    if (this._notificationUseCase && booking.providerUserId) {
      try {
        const customerDisplayName = booking.customerName || APPLICATION_CONSTANTS.REVIEWS.A_CUSTOMER;
        await this._notificationUseCase.execute({
          recipientId: booking.providerUserId,
          type: APPLICATION_CONSTANTS.REVIEWS.REVIEW_RECEIVED,
          title_code: APPLICATION_CONSTANTS.REVIEWS.REVIEW_RECEIVED,
          title: APPLICATION_CONSTANTS.REVIEWS.NEW_REVIEW_RECEIVED,
          message: `${customerDisplayName} left a ${createdReview.rating}-star review for booking #${booking.bookingNumber}.`
        });
      } catch {}
    }

    return ReviewMapper.toDto(createdReview);
  }
}
