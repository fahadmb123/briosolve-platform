import { AI_MESSAGES } from "./ai.messages";
import { AUTH_MESSAGES } from "./auth.messages";
import { BOOKING_MESSAGES } from "./booking.messages";
import { CHAT_MESSAGES } from "./chat.messages";
import { COMMUNICATION_MESSAGES } from "./communication.messages";
import { DASHBOARD_MESSAGES } from "./dashboard.messages";
import { KYC_VERIFICATION_MESSAGES } from "./kyc-verification.messages";
import { NOTIFICATION_MESSAGES } from "./notification.messages";
import { PAYMENT_MESSAGES } from "./payment.messages";
import { QUOTATION_SUBMISSION_MESSAGES } from "./quotation-submission.messages";
import { REVIEWS_MESSAGES } from "./reviews.messages";
import { SERVICE_CATALOG_MESSAGES } from "./service-catalog.messages";
import { SERVICE_REQUEST_MESSAGES } from "./service-request.messages";
import { SUBSCRIPTION_MESSAGES } from "./subscription.messages";
import { SUPPORT_MESSAGES } from "./support.messages";
import { USER_MANAGEMENT_MESSAGES } from "./user-management.messages";
import { WALLET_MESSAGES } from "./wallet.messages";

export const RESPONSE_MESSAGES = {
  AI: AI_MESSAGES,
  AUTH: AUTH_MESSAGES,
  BOOKING: BOOKING_MESSAGES,
  CHAT: CHAT_MESSAGES,
  COMMUNICATION: COMMUNICATION_MESSAGES,
  DASHBOARD: DASHBOARD_MESSAGES,
  KYC_VERIFICATION: KYC_VERIFICATION_MESSAGES,
  NOTIFICATION: NOTIFICATION_MESSAGES,
  PAYMENT: PAYMENT_MESSAGES,
  QUOTATION_SUBMISSION: QUOTATION_SUBMISSION_MESSAGES,
  REVIEWS: REVIEWS_MESSAGES,
  SERVICE_CATALOG: SERVICE_CATALOG_MESSAGES,
  SERVICE_REQUEST: SERVICE_REQUEST_MESSAGES,
  SUBSCRIPTION: SUBSCRIPTION_MESSAGES,
  SUPPORT: SUPPORT_MESSAGES,
  USER_MANAGEMENT: USER_MANAGEMENT_MESSAGES,
  WALLET: WALLET_MESSAGES,
} as const;
