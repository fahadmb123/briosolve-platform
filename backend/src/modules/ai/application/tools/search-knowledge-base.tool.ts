import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";

export interface SearchKnowledgeBaseToolArgs {
    query: string;
}

export class SearchKnowledgeBaseTool implements IAgentTool<SearchKnowledgeBaseToolArgs> {
    readonly name = "search_knowledge_base";
    readonly description = "Use this tool to search platform policies, FAQs, and rules (like Escrow, Privacy Policy, Refunds).";
    readonly parameters = {
        type: "object",
        properties: {
            query: {
                type: "string",
                description: "Search query or topic about platform policies, FAQs, terms, or rules",
            },
        },
        required: ["query"],
    };

    constructor(
        private readonly _embeddingService: IEmbeddingService,
        private readonly _knowledgeBaseRepository: IKnowledgeBaseRepository
    ) {}

    async execute(args: SearchKnowledgeBaseToolArgs, _context: ToolExecutionContext): Promise<unknown> {
        const query = args?.query?.trim();
        if (!query) {
            return {
                error: "Search query is required",
            };
        }

        try {
            const queryVector = await this._embeddingService.generateEmbedding(query);
            const chunks = await this._knowledgeBaseRepository.searchSimilar(queryVector, 3);

            if (!chunks || chunks.length === 0) {
                return {
                    results: "No relevant policies, FAQs, or rules found in the knowledge base.",
                };
            }

            return {
                results: chunks.join("\n\n---\n\n"),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Knowledge base search failed";
            return {
                error: msg,
            };
        }
    }
}
