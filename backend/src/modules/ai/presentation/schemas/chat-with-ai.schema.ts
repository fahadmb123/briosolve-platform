import { z } from "zod";

export const chatWithAiSchema = z.object({
    message: z.string().min(1, "Message is required"),
    serviceRequestId: z.string().optional(),
    sessionId: z.string().uuid().optional(),
});

export type ChatWithAiInput = z.infer<typeof chatWithAiSchema>;
