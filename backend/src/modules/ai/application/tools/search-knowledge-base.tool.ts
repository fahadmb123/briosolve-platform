import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface SearchKnowledgeBaseToolArgs {
    query: string;
}

export class SearchKnowledgeBaseTool implements IAgentTool<SearchKnowledgeBaseToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.SEARCH_KNOWLEDGE_BASE;
    readonly description = APPLICATION_CONSTANTS.AI.USE_THIS_TOOL_TO_SEARCH_PLATFORM_POLICIES_FAQS_A;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            query: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.SEARCH_QUERY_OR_TOPIC_ABOUT_PLATFORM_POLICIES_FA,
            },
        },
        required: [APPLICATION_CONSTANTS.AI.QUERY],
    };

    constructor(
        private readonly _embeddingService: IEmbeddingService,
        private readonly _knowledgeBaseRepository: IKnowledgeBaseRepository
    ) {}

    async execute(args: SearchKnowledgeBaseToolArgs, _context: ToolExecutionContext): Promise<unknown> {
        const query = args?.query?.trim();
        if (!query) {
            return {
                error: APPLICATION_CONSTANTS.AI.SEARCH_QUERY_IS_REQUIRED,
            };
        }

        try {
            const queryVector = await this._embeddingService.generateEmbedding(query);
            const chunks = await this._knowledgeBaseRepository.searchSimilar(queryVector, 3);

            if (!chunks || chunks.length === 0) {
                return {
                    results: APPLICATION_CONSTANTS.AI.NO_RELEVANT_POLICIES_FAQS_OR_RULES_FOUND_IN_THE_,
                };
            }

            return {
                results: chunks.join(APPLICATION_CONSTANTS.AI.STR__2),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.KNOWLEDGE_BASE_SEARCH_FAILED;
            return {
                error: msg,
            };
        }
    }
}
