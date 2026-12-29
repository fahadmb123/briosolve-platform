import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IReviewRepository } from "../../../domain/repositories/IReview.repository";
import { ModerateReviewRequestDto } from "../../dtos/request/moderate-review.request.dto";
import { ReviewResponseDto } from "../../dtos/response/review-response.dto";
import { ReviewMapper } from "../../mappers/review.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class ModerateReviewUseCase implements IUseCase<ModerateReviewRequestDto, ReviewResponseDto> {
  constructor(private readonly _reviewRepo: IReviewRepository) {}

  async execute(input: ModerateReviewRequestDto): Promise<ReviewResponseDto> {
    if (!input.reviewId) {
      throw new ApplicationError(ERROR_CODES.MISSING_REVIEW_ID, ERROR_MESSAGES.REVIEWS.REVIEW_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
    }

    const existing = await this._reviewRepo.findById(input.reviewId);
    if (!existing) {
      throw new ApplicationError(ERROR_CODES.REVIEW_NOT_FOUND, ERROR_MESSAGES.REVIEWS.REVIEW_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
    }

    const updated = await this._reviewRepo.updateModeration(input.reviewId, {
      isHidden: input.isHidden,
      isReported: input.isReported
    });

    if (!updated) {
      throw new ApplicationError(ERROR_CODES.MODERATION_FAILED, ERROR_MESSAGES.REVIEWS.FAILED_TO_UPDATE_REVIEW_MODERATION_STATUS, ERROR_KINDS.INTERNAL);
    }

    return ReviewMapper.toDto(updated);
  }
}
