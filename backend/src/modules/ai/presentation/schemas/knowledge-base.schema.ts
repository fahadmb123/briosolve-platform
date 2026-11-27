import { z } from "zod";

export const searchKnowledgeBaseSchema = z.object({
    query: z.string().min(1, "Search query is required"),
});

export type SearchKnowledgeBaseInput = z.infer<typeof searchKnowledgeBaseSchema>;
