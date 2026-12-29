import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { ICategoryRepository } from "../../../service-catalog/domain/repositories/ICategoryRepository";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetAvailableServicesToolArgs {
    search?: string;
}

export class GetAvailableServicesTool implements IAgentTool<GetAvailableServicesToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_AVAILABLE_SERVICES;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_LIVE_ACTIVE_SERVICE_CATEGORIES_AND_SUB;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            search: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.OPTIONAL_SEARCH_QUERY_TO_FILTER_CATEGORIES_OR_SE,
            },
        },
    };

    constructor(
        private readonly _categoryRepository: ICategoryRepository
    ) {}

    async execute(args: GetAvailableServicesToolArgs, _context: ToolExecutionContext): Promise<unknown> {
        try {
            const result = await this._categoryRepository.get({
                page: 1,
                limit: 100,
                filter: APPLICATION_CONSTANTS.AI.ACTIVE,
                search: args?.search ? args.search.trim() : undefined,
            });

            const activeCategories = (result.categories || []).filter((c) => c.status === APPLICATION_CONSTANTS.AI.ACTIVE);

            return {
                totalCategories: activeCategories.length,
                categories: activeCategories.map((c) => ({
                    id: c.id,
                    name: c.name,
                    description: c.description || APPLICATION_CONSTANTS.AI.EMPTY,
                    services: (c.services || [])
                        .filter((s) => s.status === APPLICATION_CONSTANTS.AI.ACTIVE)
                        .map((s) => ({
                            id: s.id,
                            name: s.name,
                            description: s.description || APPLICATION_CONSTANTS.AI.EMPTY,
                        })),
                })),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_RETRIEVE_AVAILABLE_SERVICES;
            return {
                error: msg,
            };
        }
    }
}
