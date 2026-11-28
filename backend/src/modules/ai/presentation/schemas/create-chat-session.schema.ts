import { z } from "zod";

export const createAiChatSessionSchema = z.object({
    title: z.string().max(255).optional(),
});

export type CreateAiChatSessionInput = z.infer<typeof createAiChatSessionSchema>;
