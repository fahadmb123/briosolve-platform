import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const reopenServiceRequestSchema = z.object({
    urgency: z.enum([VALIDATION_MESSAGES.SERVICE_REQUEST.TODAY, VALIDATION_MESSAGES.SERVICE_REQUEST.THIS_WEEK, VALIDATION_MESSAGES.SERVICE_REQUEST.SPECIFIC_DATE, VALIDATION_MESSAGES.SERVICE_REQUEST.FLEXIBLE]),
    specificDate: z.string().optional().nullable(),
    availableTimeFrom: z.string().optional(),
    availableTimeTo: z.string().optional()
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

    if (data.availableTimeFrom && data.availableTimeTo) {
        if (data.availableTimeFrom >= data.availableTimeTo) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: VALIDATION_MESSAGES.SERVICE_REQUEST.AVAILABLE_END_TIME_MUST_BE_LATER_THAN_START_TIME,
                path: [VALIDATION_MESSAGES.SERVICE_REQUEST.AVAILABLETIMETO]
            });
        }
    }

    if (data.specificDate && data.availableTimeTo) {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, VALIDATION_MESSAGES.SERVICE_REQUEST.STR_0);
        const day = String(now.getDate()).padStart(2, VALIDATION_MESSAGES.SERVICE_REQUEST.STR_0);
        const todayStr = [year, month, day].join(VALIDATION_MESSAGES.SERVICE_REQUEST.DATE_SEPARATOR);
        if (data.specificDate === todayStr) {
            const [hours, minutes] = data.availableTimeTo.split(VALIDATION_MESSAGES.SERVICE_REQUEST.STR_).map(Number);
            const deadline = new Date();
            deadline.setHours(
                !isNaN(hours) ? hours : 23,
                !isNaN(minutes) ? minutes : 59,
                59,
                999
            );
            if (now.getTime() >= deadline.getTime()) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: VALIDATION_MESSAGES.SERVICE_REQUEST.THE_SCHEDULED_TIME_FOR_TODAY_HAS_ALREADY_PASSED_,
                    path: [VALIDATION_MESSAGES.SERVICE_REQUEST.AVAILABLETIMETO]
                });
            }
        } else if (data.specificDate < todayStr) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: VALIDATION_MESSAGES.SERVICE_REQUEST.SELECTED_DATE_CANNOT_BE_IN_THE_PAST,
                path: [VALIDATION_MESSAGES.SERVICE_REQUEST.SPECIFICDATE]
            });
        }
    }
});

export type ReopenServiceRequestSchema = z.infer<typeof reopenServiceRequestSchema>;
