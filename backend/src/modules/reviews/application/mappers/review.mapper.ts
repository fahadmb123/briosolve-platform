import { Review } from "../../domain/entities/review.entity";
import { ReviewResponseDto } from "../dtos/response/review-response.dto";
import { CreateReviewRepoParams } from "../../domain/repositories/IReview.repository";
import { ReviewRatingService } from "../services/review-rating.service";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export class ReviewMapper {
  private static parseDate(val: unknown): Date {
    if (!val) return new Date();
    if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
      const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
      return new Date(Number(epoch));
    }
    return new Date(val as string | number | Date);
  }

  private static parseNullableDate(val: unknown): Date | null {
    if (!val) return null;
    if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
      const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
      return new Date(Number(epoch));
    }
    return new Date(val as string | number | Date);
  }

  public static toDomain(
    record: {
      id: string;
      booking_id: string;
      customer_id: string;
      provider_id: string;
      rating?: number;
      title?: string | null;
      comment?: string | null;
      aspect_ratings?: unknown;
      provider_reply?: string | null;
      provider_replied_at?: unknown;
      is_reported?: boolean;
      is_hidden?: boolean;
      created_at?: unknown;
      updated_at?: unknown;
    },
    extra?: {
      customerName?: string | null;
      customerAvatar?: string | null;
      providerName?: string | null;
      providerBusinessName?: string | null;
      providerAvatar?: string | null;
      providerUserId?: string | null;
      bookingNumber?: string | null;
      serviceTitle?: string | null;
    }
  ): Review {
    return new Review(
      record.id,
      record.booking_id,
      record.customer_id,
      record.provider_id,
      record.rating ?? 0,
      record.title ?? APPLICATION_CONSTANTS.REVIEWS.EMPTY,
      record.comment ?? APPLICATION_CONSTANTS.REVIEWS.EMPTY,
      record.aspect_ratings as Review["aspectRatings"],
      record.provider_reply ?? null,
      this.parseNullableDate(record.provider_replied_at),
      Boolean(record.is_reported),
      Boolean(record.is_hidden),
      this.parseDate(record.created_at),
      this.parseDate(record.updated_at),
      extra?.customerName,
      extra?.customerAvatar,
      extra?.providerName,
      extra?.providerBusinessName,
      extra?.providerAvatar,
      extra?.providerUserId,
      extra?.bookingNumber,
      extra?.serviceTitle
    );
  }

  public static toDto(review: Review): ReviewResponseDto {
    return {
      id: review.id,
      bookingId: review.bookingId,
      customerId: review.customerId,
      providerId: review.providerId,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      aspectRatings: review.aspectRatings,
      providerReply: review.providerReply,
      providerRepliedAt: review.providerRepliedAt ? ReviewRatingService.toIsoDateString(review.providerRepliedAt) : null,
      isReported: review.isReported,
      isHidden: review.isHidden,
      createdAt: ReviewRatingService.toIsoDateString(review.createdAt),
      updatedAt: ReviewRatingService.toIsoDateString(review.updatedAt),
      customerName: review.customerName,
      customerAvatar: review.customerAvatar,
      providerName: review.providerName,
      providerBusinessName: review.providerBusinessName,
      providerAvatar: review.providerAvatar,
      providerUserId: review.providerUserId,
      bookingNumber: review.bookingNumber,
      serviceTitle: review.serviceTitle
    };
  }

  public static toPersistence(params: CreateReviewRepoParams): Record<string, unknown> {
    return {
      id: params.id,
      booking_id: params.bookingId,
      customer_id: params.customerId,
      provider_id: params.providerId,
      rating: params.rating,
      title: params.title || null,
      comment: params.comment,
      aspect_ratings: params.aspectRatings || null,
      provider_reply: null,
      provider_replied_at: null,
      is_reported: false,
      is_hidden: false
    };
  }
}
