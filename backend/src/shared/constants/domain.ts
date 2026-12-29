export const USER_ROLES = {
  CUSTOMER: "CUSTOMER",
  PROVIDER: "PROVIDER",
  ADMIN: "ADMIN",
} as const;

export const ACCOUNT_STATUS = {
  ACTIVE: "ACTIVE",
} as const;

export const CHAT_MESSAGE_TYPES = {
  TEXT: "TEXT",
} as const;

export const BOOKING_ACTIONS = {
  ACCEPT: "ACCEPT",
} as const;

export const REVIEW_FILTERS = {
  REPLIED: "REPLIED",
  UNREPLIED: "UNREPLIED",
} as const;

export const OTP_PURPOSES = {
  FORGOT_PASSWORD: "FORGOT_PASSWORD",
  CREATE_PROVIDER: "CREATE_PROVIDER",
  REACTIVATE_ACCOUNT: "REACTIVATE_ACCOUNT",
  BECOME_PROVIDER: "BECOME_PROVIDER",
  BECOME_CUSTOMER: "BECOME_CUSTOMER",
  UPDATE: "UPDATE",
  CREATE_CUSTOMER: "CREATE_CUSTOMER",
} as const;

export const SUPPORT_CONSTANTS = {
  BOOKING: "BOOKING",
  GENERAL: "GENERAL",
  GENERAL_INQUIRY: "GENERAL_INQUIRY",
  GENERAL_INQUIRY_LABEL: "General Inquiry",
  PROVIDER_LABEL: "Provider",
  CUSTOMER_LABEL: "Customer",
} as const;

export const AI_LIMIT_KEYS = {
  CONTEXT_LENGTH: "ai_context_length",
  SESSIONS_LIMIT: "ai_sessions_limit",
} as const;

export const TYPE_NAMES = {
  STRING: "string",
  NUMBER: "number",
} as const;


export const BOOKING_PAYMENT_STATUS = {
  ADVANCE_PAID: "ADVANCE_PAID",
} as const;

export const KYC_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;

export const KYC_DOCUMENT_TYPES = {
  IDENTITY: "IDENTITY",
  CERTIFICATE: "CERTIFICATE",
} as const;
