import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const updateTicketStatusSchema = z.object({
  status: z.enum([VALIDATION_MESSAGES.SUPPORT.OPEN, VALIDATION_MESSAGES.SUPPORT.UNDER_REVIEW, VALIDATION_MESSAGES.SUPPORT.RESOLVED, VALIDATION_MESSAGES.SUPPORT.CLOSED]),
  resolutionNote: z.string().trim().max(1000).optional().nullable()
});

export type UpdateTicketStatusSchemaType = z.infer<typeof updateTicketStatusSchema>;
