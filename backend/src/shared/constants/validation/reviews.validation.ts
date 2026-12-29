export const REVIEWS_VALIDATION = {
  INVALID_BOOKING_IDENTIFIER: "Invalid booking identifier",
  RATING_MUST_BE_AT_LEAST_1_STAR: "Rating must be at least 1 star",
  RATING_CANNOT_EXCEED_5_STARS: "Rating cannot exceed 5 stars",
  TITLE_CANNOT_EXCEED_150_CHARACTERS: "Title cannot exceed 150 characters",
  COMMENT_MUST_BE_AT_LEAST_5_CHARACTERS: "Comment must be at least 5 characters",
  COMMENT_CANNOT_EXCEED_2000_CHARACTERS: "Comment cannot exceed 2000 characters",
  REPLY_TEXT_MUST_BE_AT_LEAST_2_CHARACTERS: "Reply text must be at least 2 characters",
  REPLY_TEXT_CANNOT_EXCEED_1500_CHARACTERS: "Reply text cannot exceed 1500 characters",
} as const;
