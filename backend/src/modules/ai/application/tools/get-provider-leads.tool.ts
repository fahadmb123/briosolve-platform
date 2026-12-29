import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetProviderServiceRequestsInputDto } from "../../../service-request/application/use-cases/queries/getProviderServiceRequests.useCase";
import { GetProviderRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetProviderLeadsToolArgs {
    status?: string;
    urgency?: string;
    search?: string;
}

export class GetProviderLeadsTool implements IAgentTool<GetProviderLeadsToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_PROVIDER_LEADS;
    readonly supportedRoles = [USER_ROLES.PROVIDER] as const;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_ACTIVE_CUSTOMER_SERVICE_REQUESTS_AND_L;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            status: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.FILTER_BY_STATUS_PENDING_OPEN_FOR_BIDDING_ACTIVE,
            },
            urgency: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.FILTER_BY_URGENCY_IMMEDIATE_FLEXIBLE_OR_SCHEDULE,
            },
            search: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.OPTIONAL_SEARCH_QUERY_TO_FILTER_REQUESTS_BY_TITL,
            },
        },
    };

    constructor(
        private readonly _getProviderServiceRequestsUseCase: IUseCase<GetProviderServiceRequestsInputDto, GetProviderRequestsOutputDto>
    ) {}

    async execute(args: GetProviderLeadsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: APPLICATION_CONSTANTS.AI.USER_AUTHENTICATION_REQUIRED_TO_RETRIEVE_PROVIDE_2,
            };
        }

        try {
            const result = await this._getProviderServiceRequestsUseCase.execute({
                userId: context.userId,
                page: 1,
                limit: 10,
                status: args?.status || APPLICATION_CONSTANTS.AI.PENDING,
                urgency: args?.urgency,
                search: args?.search,
            });

            return {
                total: result.total,
                leads: (result.requests || []).map((r) => {
                    const loc = r.address_details
                        ? `${r.address_details.area || APPLICATION_CONSTANTS.AI.EMPTY}, ${r.address_details.city || APPLICATION_CONSTANTS.AI.EMPTY}`.trim().replace(/^,|,$/g, APPLICATION_CONSTANTS.AI.EMPTY)
                        : APPLICATION_CONSTANTS.AI.LOCAL;
                    return {
                        id: r.id,
                        title: r.title,
                        category: r.category_name || APPLICATION_CONSTANTS.AI.EMPTY,
                        subService: r.subservice_name || APPLICATION_CONSTANTS.AI.EMPTY,
                        urgency: r.urgency,
                        budget: r.budget_amount ? `₹${r.budget_amount}` : (r.budget_type || APPLICATION_CONSTANTS.AI.OPEN_BID),
                        location: loc || APPLICATION_CONSTANTS.AI.LOCAL,
                        quotesCount: r.quotations_count ?? 0,
                        hasQuoted: r.has_quoted ?? false,
                        status: r.status,
                        createdAt: r.created_at ? r.created_at.toString() : APPLICATION_CONSTANTS.AI.EMPTY,
                    };
                }),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_RETRIEVE_PROVIDER_LEADS;
            return {
                error: msg,
            };
        }
    }
}
