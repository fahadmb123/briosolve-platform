import { z } from "zod";

export const chatWithAiSchema = z
    .object({
        message: z.string().min(1, "Message is required").optional(),
        content: z.string().min(1).optional(),
        serviceRequestId: z.string().optional(),
        body: z
            .object({
                message: z.string().min(1, "Message is required").optional(),
                content: z.string().min(1).optional(),
                serviceRequestId: z.string().optional(),
            })
            .optional(),
    })
    .refine(
        (data) =>
            Boolean(
                (data.message && data.message.trim().length > 0) ||
                (data.content && data.content.trim().length > 0) ||
                (data.body?.message && data.body.message.trim().length > 0) ||
                (data.body?.content && data.body.content.trim().length > 0)
            ),
        {
            message: "Message is required",
            path: ["message"],
        }
    );

export type ChatWithAiInput = z.infer<typeof chatWithAiSchema>;
