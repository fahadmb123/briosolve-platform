import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetTopDemandedServicesInputDto } from "../use-cases/insights/getTopDemandedServices.useCase";
import { GetTopDemandedServicesResponseDto } from "../dtos/response/top-demanded-services.response.dto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetTopDemandedServicesToolArgs {
    categoryId?: string;
    limit?: number;
}

export class GetTopDemandedServicesTool implements IAgentTool<GetTopDemandedServicesToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_TOP_DEMANDED_SERVICES;
    readonly supportedRoles = [USER_ROLES.PROVIDER] as const;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_TOP_IN_DEMAND_SERVICES_BASED_ON_CUSTOM;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            categoryId: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.OPTIONAL_CATEGORY_ID_TO_FILTER_SERVICES_BY_TRADE
            },
            limit: {
                type: APPLICATION_CONSTANTS.AI.NUMBER,
                description: APPLICATION_CONSTANTS.AI.NUMBER_OF_TOP_IN_DEMAND_SERVICES_TO_RETRIEVE_DEF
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
                    averagePrice: s.averagePrice > 0 ? `₹${s.averagePrice}` : APPLICATION_CONSTANTS.AI.VARIABLE,
                    demandLevel: s.demandLevel,
                    isOfferedByYou: s.isOfferedByProvider,
                    recommendation: s.recommendationReason
                }))
            };
        } catch (error: unknown) {
            return {
                error: APPLICATION_CONSTANTS.AI.UNABLE_TO_RETRIEVE_TOP_DEMANDED_SERVICES_AT_THIS,
                message: (error as { message?: string })?.message || APPLICATION_CONSTANTS.AI.UNKNOWN_ERROR
            };
        }
    }
}
