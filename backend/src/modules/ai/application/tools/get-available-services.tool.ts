import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { ICategoryRepository } from "../../../service-catalog/domain/repositories/ICategoryRepository";

export interface GetAvailableServicesToolArgs {
    search?: string;
}

export class GetAvailableServicesTool implements IAgentTool<GetAvailableServicesToolArgs> {
    readonly name = "get_available_services";
    readonly description = "Retrieves live active service categories and sub-services offered on BrioSolve directly from the database. Call this whenever the user asks what services are available, asks if a particular service is offered, or asks about service catalog options.";
    readonly parameters = {
        type: "object",
        properties: {
            search: {
                type: "string",
                description: "Optional search query to filter categories or services by name (e.g. 'AC', 'plumbing', 'cleaning')",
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
                filter: "ACTIVE",
                search: args?.search ? args.search.trim() : undefined,
            });

            const activeCategories = (result.categories || []).filter((c) => c.status === "ACTIVE");

            return {
                totalCategories: activeCategories.length,
                categories: activeCategories.map((c) => ({
                    id: c.id,
                    name: c.name,
                    description: c.description || "",
                    services: (c.services || [])
                        .filter((s) => s.status === "ACTIVE")
                        .map((s) => ({
                            id: s.id,
                            name: s.name,
                            description: s.description || "",
                        })),
                })),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Failed to retrieve available services";
            return {
                error: msg,
            };
        }
    }
}
