import { AI_APPLICATION } from "./ai.application";
import { AUTH_APPLICATION } from "./auth.application";
import { BOOKING_APPLICATION } from "./booking.application";
import { CHAT_APPLICATION } from "./chat.application";
import { DASHBOARD_APPLICATION } from "./dashboard.application";
import { KYC_VERIFICATION_APPLICATION } from "./kyc-verification.application";
import { NOTIFICATION_APPLICATION } from "./notification.application";
import { PAYMENT_APPLICATION } from "./payment.application";
import { QUOTATION_SUBMISSION_APPLICATION } from "./quotation-submission.application";
import { REVIEWS_APPLICATION } from "./reviews.application";
import { SERVICE_CATALOG_APPLICATION } from "./service-catalog.application";
import { SERVICE_REQUEST_APPLICATION } from "./service-request.application";
import { SUBSCRIPTION_APPLICATION } from "./subscription.application";
import { SUPPORT_APPLICATION } from "./support.application";
import { USER_MANAGEMENT_APPLICATION } from "./user-management.application";
import { WALLET_APPLICATION } from "./wallet.application";

export const APPLICATION_CONSTANTS = {
  AI: AI_APPLICATION,
  AUTH: AUTH_APPLICATION,
  BOOKING: BOOKING_APPLICATION,
  CHAT: CHAT_APPLICATION,
  DASHBOARD: DASHBOARD_APPLICATION,
  KYC_VERIFICATION: KYC_VERIFICATION_APPLICATION,
  NOTIFICATION: NOTIFICATION_APPLICATION,
  PAYMENT: PAYMENT_APPLICATION,
  QUOTATION_SUBMISSION: QUOTATION_SUBMISSION_APPLICATION,
  REVIEWS: REVIEWS_APPLICATION,
  SERVICE_CATALOG: SERVICE_CATALOG_APPLICATION,
  SERVICE_REQUEST: SERVICE_REQUEST_APPLICATION,
  SUBSCRIPTION: SUBSCRIPTION_APPLICATION,
  SUPPORT: SUPPORT_APPLICATION,
  USER_MANAGEMENT: USER_MANAGEMENT_APPLICATION,
  WALLET: WALLET_APPLICATION,
} as const;
