import { BaseRepository } from "../../../../shared/base/repository/baseRepository";
import { Review, ReviewAspectRatings } from "../entities/review.entity";

export interface CreateReviewRepoParams {
  id: string;
  bookingId: string;
  customerId: string;
  providerId: string;
  rating: number;
  title?: string | null;
  comment: string;
  aspectRatings?: ReviewAspectRatings | null;
}

export interface GetProviderReviewsParams {
  providerId: string;
  search?: string;
  rating?: number;
  replied?: "REPLIED" | "UNREPLIED";
  page?: number;
  limit?: number;
  includeHidden?: boolean;
}

export interface ProviderReviewsResult {
  reviews: Review[];
  total: number;
  totalReviews: number;
  unrepliedCount: number;
  averageRating: number;
  ratingCounts: Record<number, number>;
}

export interface GetCustomerReviewsParams {
  customerId: string;
  search?: string;
  rating?: number;
  page?: number;
  limit?: number;
}

export interface CustomerReviewsResult {
  reviews: Review[];
  total: number;
  averageRating: number;
  totalReviews: number;
  ratingCounts: Record<number, number>;
}

export interface GetAdminReviewsParams {
  search?: string;
  rating?: number;
  isReported?: boolean;
  isHidden?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminReviewsResult {
  reviews: Review[];
  total: number;
  reportedCount: number;
}

export interface ReviewBookingEligibility {
  id: string;
  customerId: string;
  customerName?: string | null;
  providerId: string;
  providerUserId?: string | null;
  status: string;
  bookingNumber: string;
  serviceTitle: string | null;
}

export interface IReviewRepository extends BaseRepository<Review | null> {
  findBookingEligibility(bookingId: string): Promise<ReviewBookingEligibility | null>;
  createReview(params: CreateReviewRepoParams): Promise<Review>;
  findByBookingId(bookingId: string): Promise<Review | null>;
  findProviderReviews(params: GetProviderReviewsParams): Promise<ProviderReviewsResult>;
  findCustomerReviews(params: GetCustomerReviewsParams): Promise<CustomerReviewsResult>;
  findAdminReviews(params: GetAdminReviewsParams): Promise<AdminReviewsResult>;
  replyToReview(reviewId: string, replyText: string): Promise<Review | null>;
  updateModeration(reviewId: string, data: { isHidden?: boolean; isReported?: boolean }): Promise<Review | null>;
  getProviderRatingSummary(providerId: string): Promise<{ averageRating: number; totalReviews: number; ratingCounts: Record<number, number> }>;
}
