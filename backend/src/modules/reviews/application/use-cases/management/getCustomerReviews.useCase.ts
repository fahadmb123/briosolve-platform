import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IReviewRepository } from "../../../domain/repositories/IReview.repository";
import { GetCustomerReviewsRequestDto } from "../../dtos/request/get-customer-reviews.request.dto";
import { CustomerReviewsResponseDto } from "../../dtos/response/customer-reviews-response.dto";
import { ReviewMapper } from "../../mappers/review.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class GetCustomerReviewsUseCase implements IUseCase<GetCustomerReviewsRequestDto, CustomerReviewsResponseDto> {
  constructor(private readonly _reviewRepo: IReviewRepository) {}

  async execute(input: GetCustomerReviewsRequestDto): Promise<CustomerReviewsResponseDto> {
    if (!input.customerId) {
      throw new ApplicationError(ERROR_CODES.MISSING_CUSTOMER_ID, ERROR_MESSAGES.REVIEWS.CUSTOMER_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
    }

    const page = input.page && input.page > 0 ? input.page : 1;
    const limit = input.limit && input.limit > 0 ? input.limit : 10;

    const result = await this._reviewRepo.findCustomerReviews({
      customerId: input.customerId,
      search: input.search,
      rating: input.rating,
      page,
      limit
    });

    const totalPages = Math.ceil(result.total / limit) || 1;

    return {
      reviews: result.reviews.map(ReviewMapper.toDto),
      averageRating: result.averageRating,
      totalReviews: result.totalReviews,
      ratingCounts: result.ratingCounts,
      pagination: {
        page,
        limit,
        totalPages,
        total: result.total
      }
    };
  }
}
