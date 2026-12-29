import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const createCategorySchema = z.object({
  name: z.string().min(1, VALIDATION_MESSAGES.SERVICE_CATALOG.CATEGORY_NAME_IS_REQUIRED).toLowerCase(),
  description: z.string().optional(),
  status: z.enum([VALIDATION_MESSAGES.SERVICE_CATALOG.ACTIVE, VALIDATION_MESSAGES.SERVICE_CATALOG.INACTIVE]).default(VALIDATION_MESSAGES.SERVICE_CATALOG.ACTIVE)
});
