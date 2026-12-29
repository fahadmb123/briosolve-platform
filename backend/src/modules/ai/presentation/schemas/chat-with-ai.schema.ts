import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const chatWithAiSchema = z.object({
    message: z.string().min(1, VALIDATION_MESSAGES.AI.MESSAGE_IS_REQUIRED),
    serviceRequestId: z.string().optional(),
    sessionId: z.string().uuid().optional(),
});

export type ChatWithAiInput = z.infer<typeof chatWithAiSchema>;
