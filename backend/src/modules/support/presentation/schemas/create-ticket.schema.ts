import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const createTicketSchema = z.object({
  targetType: z.string().trim().min(2).max(50).optional().nullable(),
  targetId: z.string().trim().optional().nullable(),
  targetNumber: z.string().trim().optional().nullable(),
  bookingId: z.string().trim().optional().nullable(),
  bookingNumber: z.string().trim().optional().nullable(),
  serviceTitle: z.string().trim().optional().nullable(),
  category: z.string().trim().min(2, VALIDATION_MESSAGES.SUPPORT.CATEGORY_IS_REQUIRED).max(100).optional().nullable(),
  categoryLabel: z.string().trim().min(2, VALIDATION_MESSAGES.SUPPORT.CATEGORY_LABEL_IS_REQUIRED).max(100).optional().nullable(),
  subject: z
    .string()
    .trim()
    .min(5, VALIDATION_MESSAGES.SUPPORT.SUBJECT_MUST_BE_AT_LEAST_5_CHARACTERS)
    .max(200, VALIDATION_MESSAGES.SUPPORT.SUBJECT_CANNOT_EXCEED_200_CHARACTERS),
  description: z
    .string()
    .trim()
    .min(15, VALIDATION_MESSAGES.SUPPORT.DESCRIPTION_MUST_BE_AT_LEAST_15_CHARACTERS)
    .max(2000, VALIDATION_MESSAGES.SUPPORT.DESCRIPTION_CANNOT_EXCEED_2000_CHARACTERS),
  metadata: z.record(z.string(), z.any()).optional().nullable(),
  authorName: z.string().trim().optional().nullable()
}).superRefine((data, ctx) => {
  const isBooking = data.targetType === VALIDATION_MESSAGES.SUPPORT.BOOKING || Boolean(data.bookingId || data.bookingNumber);
  if (isBooking && !data.targetId && !data.bookingId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: VALIDATION_MESSAGES.SUPPORT.PLEASE_SELECT_A_BOOKING_TO_LINK_WITH_THIS_TICKET,
      path: [VALIDATION_MESSAGES.SUPPORT.TARGETID]
    });
  }
});

export type CreateTicketSchema = z.infer<typeof createTicketSchema>;
