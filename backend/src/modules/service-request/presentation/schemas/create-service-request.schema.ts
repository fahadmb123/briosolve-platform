import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const createServiceRequestSchema = z.object({
    categoryId: z.string().min(1, VALIDATION_MESSAGES.SERVICE_REQUEST.CATEGORY_IS_REQUIRED),
    subserviceId: z.string().min(1, VALIDATION_MESSAGES.SERVICE_REQUEST.PLEASE_SELECT_A_SERVICE),
    title: z.string().trim().min(5, VALIDATION_MESSAGES.SERVICE_REQUEST.TITLE_MUST_BE_AT_LEAST_5_CHARACTERS).max(100, VALIDATION_MESSAGES.SERVICE_REQUEST.TITLE_CANNOT_EXCEED_100_CHARACTERS),
    description: z.string().trim().min(15, VALIDATION_MESSAGES.SERVICE_REQUEST.DESCRIPTION_MUST_BE_AT_LEAST_15_CHARACTERS).max(1000, VALIDATION_MESSAGES.SERVICE_REQUEST.DESCRIPTION_CANNOT_EXCEED_1000_CHARACTERS),
    urgency: z.enum([VALIDATION_MESSAGES.SERVICE_REQUEST.TODAY, VALIDATION_MESSAGES.SERVICE_REQUEST.THIS_WEEK, VALIDATION_MESSAGES.SERVICE_REQUEST.SPECIFIC_DATE, VALIDATION_MESSAGES.SERVICE_REQUEST.FLEXIBLE]),
    specificDate: z.string().optional().nullable(),
    selectedAddressId: z.string().min(1, VALIDATION_MESSAGES.SERVICE_REQUEST.ADDRESS_IS_REQUIRED),
    availableTimeFrom: z.string().min(1, VALIDATION_MESSAGES.SERVICE_REQUEST.AVAILABLE_START_TIME_IS_REQUIRED),
    availableTimeTo: z.string().min(1, VALIDATION_MESSAGES.SERVICE_REQUEST.AVAILABLE_END_TIME_IS_REQUIRED),
    budgetType: z.enum([VALIDATION_MESSAGES.SERVICE_REQUEST.OPEN_BID, VALIDATION_MESSAGES.SERVICE_REQUEST.FIXED]).default(VALIDATION_MESSAGES.SERVICE_REQUEST.OPEN_BID).optional(),
    budgetAmount: z.string().optional().nullable(),
    images: z.array(z.string()).min(1, VALIDATION_MESSAGES.SERVICE_REQUEST.AT_LEAST_1_IMAGE_IS_REQUIRED).max(5, VALIDATION_MESSAGES.SERVICE_REQUEST.MAXIMUM_5_IMAGES_ALLOWED),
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

export type CreateServiceRequestSchema = z.infer<typeof createServiceRequestSchema>;
