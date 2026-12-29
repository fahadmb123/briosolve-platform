export const SUBSCRIPTION_VALIDATION = {
  FEATURE_CODE_IS_REQUIRED: "Feature code is required",
  FEATURE_VALUE_IS_REQUIRED: "Feature value is required",
  PLAN_NAME_MUST_BE_BETWEEN_3_AND_50_CHARACTERS: "Plan name must be between 3 and 50 characters",
  PRICE_CANNOT_BE_NEGATIVE: "Price cannot be negative",
  PRICE_CANNOT_EXCEED_5_00_000: "Price cannot exceed ₹5,00,000",
  PLAN_SUMMARY_MUST_BE_BETWEEN_10_AND_250_CHARACTE: "Plan summary must be between 10 and 250 characters",
  DAYS_MUST_BE_AT_LEAST_1: "Days must be at least 1",
  DAYS_CANNOT_EXCEED_365: "Days cannot exceed 365",
  INVALID_PLAN_ID: "Invalid plan ID",
  RAZORPAY_ORDER_ID_IS_REQUIRED: "Razorpay order ID is required",
  RAZORPAY_PAYMENT_ID_IS_REQUIRED: "Razorpay payment ID is required",
  RAZORPAY_SIGNATURE_IS_REQUIRED: "Razorpay signature is required",
} as const;
