import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const compareQuotationsSchema = z.object({
    serviceRequestId: z.string().uuid(VALIDATION_MESSAGES.AI.INVALID_SERVICE_REQUEST_IDENTIFIER),
    topN: z.number().int().min(1).max(5).optional()
});
