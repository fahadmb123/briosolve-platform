import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IReviewRepository } from "../../../domain/repositories/IReview.repository";
import { GetProviderReviewsRequestDto } from "../../dtos/request/get-provider-reviews.request.dto";
import { ProviderReviewsSummaryResponseDto } from "../../dtos/response/provider-reviews-summary-response.dto";
import { ReviewMapper } from "../../mappers/review.mapper";
import { ReviewRatingService } from "../../services/review-rating.service";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class GetProviderReviewsUseCase implements IUseCase<GetProviderReviewsRequestDto, ProviderReviewsSummaryResponseDto> {
  constructor(private readonly _reviewRepo: IReviewRepository) {}

  async execute(input: GetProviderReviewsRequestDto): Promise<ProviderReviewsSummaryResponseDto> {
    if (!input.providerId) {
      throw new ApplicationError(ERROR_CODES.MISSING_PROVIDER_ID, ERROR_MESSAGES.REVIEWS.PROVIDER_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
    }

    const page = input.page && input.page > 0 ? input.page : 1;
    const limit = input.limit && input.limit > 0 ? input.limit : 10;

    const result = await this._reviewRepo.findProviderReviews({
      providerId: input.providerId,
      search: input.search,
      rating: input.rating,
      replied: input.replied,
      page,
      limit,
      includeHidden: input.includeHidden
    });

    const breakdown = ReviewRatingService.buildBreakdown(result.ratingCounts, result.totalReviews);
    const totalPages = Math.ceil(result.total / limit) || 1;

    return {
      providerId: input.providerId,
      averageRating: result.averageRating,
      totalReviews: result.totalReviews,
      unrepliedCount: result.unrepliedCount,
      ratingCounts: result.ratingCounts,
      breakdown,
      reviews: result.reviews.map(ReviewMapper.toDto),
      pagination: {
        page,
        limit,
        totalPages,
        total: result.total
      }
    };
  }
}
