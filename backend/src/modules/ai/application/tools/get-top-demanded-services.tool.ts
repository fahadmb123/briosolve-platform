import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetTopDemandedServicesInputDto } from "../use-cases/insights/getTopDemandedServices.useCase";
import { GetTopDemandedServicesResponseDto } from "../dtos/response/top-demanded-services.response.dto";

export interface GetTopDemandedServicesToolArgs {
    categoryId?: string;
    limit?: number;
}

export class GetTopDemandedServicesTool implements IAgentTool<GetTopDemandedServicesToolArgs> {
    readonly name = "get_top_demanded_services";
    readonly supportedRoles = ["PROVIDER"] as const;
    readonly description = "Retrieves top in-demand services based on customer service requests, booking volumes, and average pricing in the database. Use this tool when a provider asks what services are most popular, what services they should add to their profile to get more jobs, or wants to compare service demand.";
    readonly parameters = {
        type: "object",
        properties: {
            categoryId: {
                type: "string",
                description: "Optional category ID to filter services by trade category"
            },
            limit: {
                type: "number",
                description: "Number of top in-demand services to retrieve. Default is 5, max is 10"
            }
        }
    };

    constructor(
        private readonly _getTopDemandedServicesUseCase: IUseCase<GetTopDemandedServicesInputDto, GetTopDemandedServicesResponseDto>
    ) {}

    async execute(args: GetTopDemandedServicesToolArgs, context: ToolExecutionContext): Promise<unknown> {
        try {
            const limit = args?.limit ? Math.min(Math.max(1, Number(args.limit)), 10) : 5;
            const result = await this._getTopDemandedServicesUseCase.execute({
                userId: context?.userId,
                categoryId: args?.categoryId,
                limit
            });

            return {
                totalAnalyzed: result.totalAnalyzed,
                categoryName: result.categoryName,
                topServices: result.services.map((s, index) => ({
                    rank: index + 1,
                    serviceId: s.serviceId,
                    serviceName: s.serviceName,
                    categoryName: s.categoryName,
                    requestCount: s.requestCount,
                    completedBookings: s.completedCount,
                    averagePrice: s.averagePrice > 0 ? `₹${s.averagePrice}` : "Variable",
                    demandLevel: s.demandLevel,
                    isOfferedByYou: s.isOfferedByProvider,
                    recommendation: s.recommendationReason
                }))
            };
        } catch (error: unknown) {
            return {
                error: "Unable to retrieve top demanded services at this time",
                message: (error as { message?: string })?.message || "Unknown error"
            };
        }
    }
}
