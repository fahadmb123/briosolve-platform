import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const updateServiceRequestSchema = z.object({
    categoryId: z.string().optional(),
    subserviceId: z.string().optional().nullable(),
    title: z.string().trim().min(5, VALIDATION_MESSAGES.SERVICE_REQUEST.TITLE_MUST_BE_AT_LEAST_5_CHARACTERS).max(100, VALIDATION_MESSAGES.SERVICE_REQUEST.TITLE_CANNOT_EXCEED_100_CHARACTERS).optional(),
    description: z.string().trim().min(15, VALIDATION_MESSAGES.SERVICE_REQUEST.DESCRIPTION_MUST_BE_AT_LEAST_15_CHARACTERS).max(1000, VALIDATION_MESSAGES.SERVICE_REQUEST.DESCRIPTION_CANNOT_EXCEED_1000_CHARACTERS).optional(),
    urgency: z.enum([VALIDATION_MESSAGES.SERVICE_REQUEST.TODAY, VALIDATION_MESSAGES.SERVICE_REQUEST.THIS_WEEK, VALIDATION_MESSAGES.SERVICE_REQUEST.SPECIFIC_DATE, VALIDATION_MESSAGES.SERVICE_REQUEST.FLEXIBLE]).optional(),
    specificDate: z.string().optional().nullable(),
    selectedAddressId: z.string().optional(),
    availableTimeFrom: z.string().optional(),
    availableTimeTo: z.string().optional(),
    budgetType: z.enum([VALIDATION_MESSAGES.SERVICE_REQUEST.OPEN_BID, VALIDATION_MESSAGES.SERVICE_REQUEST.FIXED]).optional(),
    budgetAmount: z.string().optional().nullable(),
    images: z.array(z.string()).max(5, VALIDATION_MESSAGES.SERVICE_REQUEST.MAXIMUM_5_IMAGES_ALLOWED).optional(),
    answers: z.array(z.object({
        question_id: z.string(),
        question_label: z.string(),
        answer: z.any()
    })).optional().nullable()
}).superRefine((data, ctx) => {
    if (data.urgency === VALIDATION_MESSAGES.SERVICE_REQUEST.SPECIFIC_DATE) {
        if (!data.specificDate || !data.specificDate.trim()) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: VALIDATION_MESSAGES.SERVICE_REQUEST.SPECIFIC_DATE_IS_REQUIRED_WHEN_URGENCY_IS_SPECIF,
                path: [VALIDATION_MESSAGES.SERVICE_REQUEST.SPECIFICDATE]
            });
        }
    }
});

export type UpdateServiceRequestSchema = z.infer<typeof updateServiceRequestSchema>;

