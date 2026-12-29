import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const createReviewSchema = z.object({
  bookingId: z.string().uuid(VALIDATION_MESSAGES.REVIEWS.INVALID_BOOKING_IDENTIFIER),
  rating: z.number().int().min(1, VALIDATION_MESSAGES.REVIEWS.RATING_MUST_BE_AT_LEAST_1_STAR).max(5, VALIDATION_MESSAGES.REVIEWS.RATING_CANNOT_EXCEED_5_STARS),
  title: z.string().trim().max(150, VALIDATION_MESSAGES.REVIEWS.TITLE_CANNOT_EXCEED_150_CHARACTERS).optional().nullable(),
  comment: z.string().trim().min(5, VALIDATION_MESSAGES.REVIEWS.COMMENT_MUST_BE_AT_LEAST_5_CHARACTERS).max(2000, VALIDATION_MESSAGES.REVIEWS.COMMENT_CANNOT_EXCEED_2000_CHARACTERS),
  aspectRatings: z
    .object({
      punctuality: z.number().int().min(1).max(5).optional(),
      serviceQuality: z.number().int().min(1).max(5).optional(),
      communication: z.number().int().min(1).max(5).optional(),
      valueForMoney: z.number().int().min(1).max(5).optional()
    })
    .optional()
    .nullable()
});

export const replyReviewSchema = z.object({
  replyText: z.string().trim().min(2, VALIDATION_MESSAGES.REVIEWS.REPLY_TEXT_MUST_BE_AT_LEAST_2_CHARACTERS).max(1500, VALIDATION_MESSAGES.REVIEWS.REPLY_TEXT_CANNOT_EXCEED_1500_CHARACTERS)
});

export const moderateReviewSchema = z.object({
  isHidden: z.boolean().optional(),
  isReported: z.boolean().optional()
});
