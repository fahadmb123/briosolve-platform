import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetProviderServiceRequestsInputDto } from "../../../service-request/application/use-cases/queries/getProviderServiceRequests.useCase";
import { GetProviderRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";

export interface GetProviderLeadsToolArgs {
    status?: string;
    urgency?: string;
    search?: string;
}

export class GetProviderLeadsTool implements IAgentTool<GetProviderLeadsToolArgs> {
    readonly name = "get_provider_leads";
    readonly supportedRoles = ["PROVIDER"] as const;
    readonly description = "Retrieves active customer service requests and leads matching the provider's category and location that are currently open for quotation bidding.";
    readonly parameters = {
        type: "object",
        properties: {
            status: {
                type: "string",
                description: "Filter by status: 'PENDING' (open for bidding), 'ACTIVE', etc. Default is 'PENDING'",
            },
            urgency: {
                type: "string",
                description: "Filter by urgency: 'IMMEDIATE', 'FLEXIBLE', or 'SCHEDULED'",
            },
            search: {
                type: "string",
                description: "Optional search query to filter requests by title or description",
            },
        },
    };

    constructor(
        private readonly _getProviderServiceRequestsUseCase: IUseCase<GetProviderServiceRequestsInputDto, GetProviderRequestsOutputDto>
    ) {}

    async execute(args: GetProviderLeadsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: "User authentication required to retrieve provider leads",
            };
        }

        try {
            const result = await this._getProviderServiceRequestsUseCase.execute({
                userId: context.userId,
                page: 1,
                limit: 10,
                status: args?.status || "PENDING",
                urgency: args?.urgency,
                search: args?.search,
            });

            return {
                total: result.total,
                leads: (result.requests || []).map((r) => {
                    const loc = r.address_details
                        ? `${r.address_details.area || ""}, ${r.address_details.city || ""}`.trim().replace(/^,|,$/g, "")
                        : "Local";
                    return {
                        id: r.id,
                        title: r.title,
                        category: r.category_name || "",
                        subService: r.subservice_name || "",
                        urgency: r.urgency,
                        budget: r.budget_amount ? `₹${r.budget_amount}` : (r.budget_type || "Open bid"),
                        location: loc || "Local",
                        quotesCount: r.quotations_count ?? 0,
                        hasQuoted: r.has_quoted ?? false,
                        status: r.status,
                        createdAt: r.created_at ? r.created_at.toString() : "",
                    };
                }),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Failed to retrieve provider leads";
            return {
                error: msg,
            };
        }
    }
}
