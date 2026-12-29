import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const searchKnowledgeBaseSchema = z.object({
    query: z.string().min(1, VALIDATION_MESSAGES.AI.SEARCH_QUERY_IS_REQUIRED),
});

export type SearchKnowledgeBaseInput = z.infer<typeof searchKnowledgeBaseSchema>;
