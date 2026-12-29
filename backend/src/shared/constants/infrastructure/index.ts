import { AI_INFRASTRUCTURE } from "./ai.infrastructure";
import { AUTH_INFRASTRUCTURE } from "./auth.infrastructure";
import { BOOKING_INFRASTRUCTURE } from "./booking.infrastructure";
import { CHAT_INFRASTRUCTURE } from "./chat.infrastructure";
import { DASHBOARD_INFRASTRUCTURE } from "./dashboard.infrastructure";
import { KYC_VERIFICATION_INFRASTRUCTURE } from "./kyc-verification.infrastructure";
import { NOTIFICATION_INFRASTRUCTURE } from "./notification.infrastructure";
import { PAYMENT_INFRASTRUCTURE } from "./payment.infrastructure";
import { QUOTATION_SUBMISSION_INFRASTRUCTURE } from "./quotation-submission.infrastructure";
import { REVIEWS_INFRASTRUCTURE } from "./reviews.infrastructure";
import { SERVICE_CATALOG_INFRASTRUCTURE } from "./service-catalog.infrastructure";
import { SERVICE_REQUEST_INFRASTRUCTURE } from "./service-request.infrastructure";
import { SUBSCRIPTION_INFRASTRUCTURE } from "./subscription.infrastructure";
import { SUPPORT_INFRASTRUCTURE } from "./support.infrastructure";
import { USER_MANAGEMENT_INFRASTRUCTURE } from "./user-management.infrastructure";
import { WALLET_INFRASTRUCTURE } from "./wallet.infrastructure";

export const INFRASTRUCTURE_CONSTANTS = {
  AI: AI_INFRASTRUCTURE,
  AUTH: AUTH_INFRASTRUCTURE,
  BOOKING: BOOKING_INFRASTRUCTURE,
  CHAT: CHAT_INFRASTRUCTURE,
  DASHBOARD: DASHBOARD_INFRASTRUCTURE,
  KYC_VERIFICATION: KYC_VERIFICATION_INFRASTRUCTURE,
  NOTIFICATION: NOTIFICATION_INFRASTRUCTURE,
  PAYMENT: PAYMENT_INFRASTRUCTURE,
  QUOTATION_SUBMISSION: QUOTATION_SUBMISSION_INFRASTRUCTURE,
  REVIEWS: REVIEWS_INFRASTRUCTURE,
  SERVICE_CATALOG: SERVICE_CATALOG_INFRASTRUCTURE,
  SERVICE_REQUEST: SERVICE_REQUEST_INFRASTRUCTURE,
  SUBSCRIPTION: SUBSCRIPTION_INFRASTRUCTURE,
  SUPPORT: SUPPORT_INFRASTRUCTURE,
  USER_MANAGEMENT: USER_MANAGEMENT_INFRASTRUCTURE,
  WALLET: WALLET_INFRASTRUCTURE,
} as const;
