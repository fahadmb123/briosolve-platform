import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IReviewRepository } from "../../../domain/repositories/IReview.repository";
import { ReplyReviewRequestDto } from "../../dtos/request/reply-review.request.dto";
import { ReviewResponseDto } from "../../dtos/response/review-response.dto";
import { ReviewMapper } from "../../mappers/review.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class ReplyToReviewUseCase implements IUseCase<ReplyReviewRequestDto, ReviewResponseDto> {
  constructor(
    private readonly _reviewRepo: IReviewRepository,
    private readonly _notificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
  ) {}

  async execute(input: ReplyReviewRequestDto): Promise<ReviewResponseDto> {
    if (!input.reviewId) {
      throw new ApplicationError(ERROR_CODES.MISSING_REVIEW_ID, ERROR_MESSAGES.REVIEWS.REVIEW_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
    }
    if (!input.replyText || !input.replyText.trim()) {
      throw new ApplicationError(ERROR_CODES.MISSING_REPLY_TEXT, ERROR_MESSAGES.REVIEWS.REPLY_TEXT_CANNOT_BE_EMPTY, ERROR_KINDS.VALIDATION);
    }

    const existing = await this._reviewRepo.findById(input.reviewId);
    if (!existing) {
      throw new ApplicationError(ERROR_CODES.REVIEW_NOT_FOUND, ERROR_MESSAGES.REVIEWS.REVIEW_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
    }

    if (
      input.providerId &&
      existing.providerUserId &&
      existing.providerUserId !== input.providerId &&
      existing.providerId !== input.providerId
    ) {
      throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.REVIEWS.YOU_CAN_ONLY_REPLY_TO_YOUR_OWN_REVIEWS, ERROR_KINDS.AUTHORIZATION);
    }

    const updated = await this._reviewRepo.replyToReview(input.reviewId, input.replyText.trim());
    if (!updated) {
      throw new ApplicationError(ERROR_CODES.REPLY_FAILED, ERROR_MESSAGES.REVIEWS.FAILED_TO_RECORD_REPLY_TO_REVIEW, ERROR_KINDS.INTERNAL);
    }

    if (this._notificationUseCase && existing.customerId) {
      try {
        await this._notificationUseCase.execute({
          recipientId: existing.customerId,
          type: APPLICATION_CONSTANTS.REVIEWS.REVIEW_REPLIED,
          title_code: APPLICATION_CONSTANTS.REVIEWS.REVIEW_REPLIED,
          title: APPLICATION_CONSTANTS.REVIEWS.PROVIDER_REPLIED_TO_YOUR_REVIEW,
          message: APPLICATION_CONSTANTS.REVIEWS.THE_SERVICE_PROVIDER_HAS_POSTED_A_PUBLIC_RESPONS
        });
      } catch {}
    }

    return ReviewMapper.toDto(updated);
  }
}
