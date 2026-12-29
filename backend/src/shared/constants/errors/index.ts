import { AI_ERRORS } from "./ai.errors";
import { AUTH_ERRORS } from "./auth.errors";
import { BOOKING_ERRORS } from "./booking.errors";
import { CHAT_ERRORS } from "./chat.errors";
import { COMMUNICATION_ERRORS } from "./communication.errors";
import { DASHBOARD_ERRORS } from "./dashboard.errors";
import { KYC_VERIFICATION_ERRORS } from "./kyc-verification.errors";
import { NOTIFICATION_ERRORS } from "./notification.errors";
import { PAYMENT_ERRORS } from "./payment.errors";
import { QUOTATION_SUBMISSION_ERRORS } from "./quotation-submission.errors";
import { REVIEWS_ERRORS } from "./reviews.errors";
import { SERVICE_CATALOG_ERRORS } from "./service-catalog.errors";
import { SERVICE_REQUEST_ERRORS } from "./service-request.errors";
import { SUBSCRIPTION_ERRORS } from "./subscription.errors";
import { SUPPORT_ERRORS } from "./support.errors";
import { USER_MANAGEMENT_ERRORS } from "./user-management.errors";
import { WALLET_ERRORS } from "./wallet.errors";

export const ERROR_MESSAGES = {
  AI: AI_ERRORS,
  AUTH: AUTH_ERRORS,
  BOOKING: BOOKING_ERRORS,
  CHAT: CHAT_ERRORS,
  COMMUNICATION: COMMUNICATION_ERRORS,
  DASHBOARD: DASHBOARD_ERRORS,
  KYC_VERIFICATION: KYC_VERIFICATION_ERRORS,
  NOTIFICATION: NOTIFICATION_ERRORS,
  PAYMENT: PAYMENT_ERRORS,
  QUOTATION_SUBMISSION: QUOTATION_SUBMISSION_ERRORS,
  REVIEWS: REVIEWS_ERRORS,
  SERVICE_CATALOG: SERVICE_CATALOG_ERRORS,
  SERVICE_REQUEST: SERVICE_REQUEST_ERRORS,
  SUBSCRIPTION: SUBSCRIPTION_ERRORS,
  SUPPORT: SUPPORT_ERRORS,
  USER_MANAGEMENT: USER_MANAGEMENT_ERRORS,
  WALLET: WALLET_ERRORS,
} as const;
