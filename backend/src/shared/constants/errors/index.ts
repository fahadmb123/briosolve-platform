import { AUTH_ERRORS } from "./auth.errors";
import { CHAT_ERRORS } from "./chat.errors";
import { COMMUNICATION_ERRORS } from "./communication.errors";
import { KYC_VERIFICATION_ERRORS } from "./kyc-verification.errors";
import { PAYMENT_ERRORS } from "./payment.errors";
import { SERVICE_CATALOG_ERRORS } from "./service-catalog.errors";
import { SERVICE_REQUEST_ERRORS } from "./service-request.errors";
import { USER_MANAGEMENT_ERRORS } from "./user-management.errors";

export const ERROR_MESSAGES = {
  AUTH: AUTH_ERRORS,
  CHAT: CHAT_ERRORS,
  COMMUNICATION: COMMUNICATION_ERRORS,
  KYC_VERIFICATION: KYC_VERIFICATION_ERRORS,
  PAYMENT: PAYMENT_ERRORS,
  SERVICE_CATALOG: SERVICE_CATALOG_ERRORS,
  SERVICE_REQUEST: SERVICE_REQUEST_ERRORS,
  USER_MANAGEMENT: USER_MANAGEMENT_ERRORS,
} as const;
