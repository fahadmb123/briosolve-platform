import { z } from "zod";

export const chatWithAiSchema = z.object({
    body: z.object({
        message: z.string().min(1, "Message is required"),
        serviceRequestId: z.string().optional(),
    }),
});

export type ChatWithAiInput = z.infer<typeof chatWithAiSchema>["body"];
