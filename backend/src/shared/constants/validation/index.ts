import { AI_VALIDATION } from "./ai.validation";
import { AUTH_VALIDATION } from "./auth.validation";
import { CHAT_VALIDATION } from "./chat.validation";
import { COMMUNICATION_VALIDATION } from "./communication.validation";
import { KYC_VERIFICATION_VALIDATION } from "./kyc-verification.validation";
import { NOTIFICATION_VALIDATION } from "./notification.validation";
import { QUOTATION_SUBMISSION_VALIDATION } from "./quotation-submission.validation";
import { REVIEWS_VALIDATION } from "./reviews.validation";
import { SERVICE_CATALOG_VALIDATION } from "./service-catalog.validation";
import { SERVICE_REQUEST_VALIDATION } from "./service-request.validation";
import { SUBSCRIPTION_VALIDATION } from "./subscription.validation";
import { SUPPORT_VALIDATION } from "./support.validation";
import { USER_MANAGEMENT_VALIDATION } from "./user-management.validation";

export const VALIDATION_MESSAGES = {
  AI: AI_VALIDATION,
  AUTH: AUTH_VALIDATION,
  CHAT: CHAT_VALIDATION,
  COMMUNICATION: COMMUNICATION_VALIDATION,
  KYC_VERIFICATION: KYC_VERIFICATION_VALIDATION,
  NOTIFICATION: NOTIFICATION_VALIDATION,
  QUOTATION_SUBMISSION: QUOTATION_SUBMISSION_VALIDATION,
  REVIEWS: REVIEWS_VALIDATION,
  SERVICE_CATALOG: SERVICE_CATALOG_VALIDATION,
  SERVICE_REQUEST: SERVICE_REQUEST_VALIDATION,
  SUBSCRIPTION: SUBSCRIPTION_VALIDATION,
  SUPPORT: SUPPORT_VALIDATION,
  USER_MANAGEMENT: USER_MANAGEMENT_VALIDATION,
} as const;
