import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const uploadVerificationSchema = z.object({
    document_type: z.enum([VALIDATION_MESSAGES.KYC_VERIFICATION.IDENTITY, VALIDATION_MESSAGES.KYC_VERIFICATION.CERTIFICATE], {
        message: VALIDATION_MESSAGES.KYC_VERIFICATION.DOCUMENT_TYPE_MUST_BE_IDENTITY_OR_CERTIFICATE,
    }),
    document_name: z.string().trim().min(2, VALIDATION_MESSAGES.KYC_VERIFICATION.DOCUMENT_NAME_MUST_BE_AT_LEAST_2_CHARACTERS).max(100, VALIDATION_MESSAGES.KYC_VERIFICATION.DOCUMENT_NAME_MUST_NOT_EXCEED_100_CHARACTERS),
});

export type UploadVerificationFormData = z.infer<typeof uploadVerificationSchema>;
