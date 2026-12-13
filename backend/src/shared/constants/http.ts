export const COOKIE_NAMES = {
  ACCESS_TOKEN: "access_token",
  REFRESH_TOKEN: "refresh_token",
  REGISTRATION_ID: "registration_id",
  RESET_PASSWORD: "reset_password",
} as const;

export const HEADER_NAMES = {
  USER_AGENT: "user-agent",
} as const;

export const UPLOAD_FOLDERS = {
  CHAT: "chat",
  PROFILES: "profiles",
} as const;

export const SORT_ORDERS = {
  ASC: "asc",
  DESC: "desc",
  NEWEST: "NEWEST",
  OLDEST: "OLDEST",
  ALL: "ALL",
  URGENT: "URGENT",
  BUDGET_HIGH: "BUDGET_HIGH",
} as const;

export const ERROR_CODES = {
  TOKEN_REQUIRED: "TOKEN_REQUIRED",
  NO_FILE_PROVIDED: "NO_FILE_PROVIDED",
  UPLOAD_SERVICE_UNAVAILABLE: "UPLOAD_SERVICE_UNAVAILABLE",
  UNAUTHORIZED: "UNAUTHORIZED",
  BAD_REQUEST: "BAD_REQUEST",
  NOT_FOUND: "NOT_FOUND",
  NO_DATA: "NO_DATA",
} as const;

export const ERROR_KINDS = {
  AUTHENTICATION: "AUTHENTICATION",
  VALIDATION: "VALIDATION",
  INTERNAL: "INTERNAL",
  NOT_FOUND: "NOT_FOUND",
  UNSUPPORTED: "UNSUPPORTED",
} as const;

export const STRING_LITERALS = {
  EMPTY: "",
  TRUE: "true",
} as const;
