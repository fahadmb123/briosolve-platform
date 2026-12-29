import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const createServiceSchema = z.object({
  name: z.string().min(1, VALIDATION_MESSAGES.SERVICE_CATALOG.SERVICE_NAME_IS_REQUIRED).max(150, VALIDATION_MESSAGES.SERVICE_CATALOG.NAME_IS_TOO_LONG).toLowerCase(),
  category_id: z.string().uuid(VALIDATION_MESSAGES.SERVICE_CATALOG.INVALID_CATEGORY_ID),
  description: z.string().max(1000, VALIDATION_MESSAGES.SERVICE_CATALOG.DESCRIPTION_IS_TOO_LONG).optional(),
  status: z.enum([VALIDATION_MESSAGES.SERVICE_CATALOG.ACTIVE, VALIDATION_MESSAGES.SERVICE_CATALOG.INACTIVE]).default(VALIDATION_MESSAGES.SERVICE_CATALOG.ACTIVE),
  questions: z.any().optional()
});
