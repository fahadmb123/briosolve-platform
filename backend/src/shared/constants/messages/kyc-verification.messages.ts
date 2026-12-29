export const KYC_VERIFICATION_MESSAGES = {
  "SUBMITTED": "Submitted!",
  "UPDATED": "Updated!",
  "DELETED": "Deleted!",
  "VERIFICATION_DOCUMENTS_RETRIEVED_SUCCESSFULLY": "Verification documents retrieved successfully",
  "ADMIN_VERIFICATION_REQUESTS_RETRIEVED_SUCCESSFULLY": "Admin verification requests retrieved successfully",
  KYC_STATUS_UPDATED: (status: string) => `KYC status updated to ${status}!`
} as const;
