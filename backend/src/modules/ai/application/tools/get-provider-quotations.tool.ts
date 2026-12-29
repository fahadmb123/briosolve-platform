import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetProviderQuotationsInputDto } from "../../../quotation-submission/application/dtos/request/get-provider-quotations.dto";
import { ProviderQuotationsResponseDto } from "../../../quotation-submission/application/dtos/response/provider-quotations-response.dto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetProviderQuotationsToolArgs {
    status?: string;
}

export class GetProviderQuotationsTool implements IAgentTool<GetProviderQuotationsToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_PROVIDER_QUOTATIONS;
    readonly supportedRoles = [USER_ROLES.PROVIDER] as const;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_QUOTATIONS_AND_BIDS_SUBMITTED_BY_THIS_;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            status: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.OPTIONAL_FILTER_BY_QUOTATION_STATUS_PENDING_ACCE,
            },
        },
    };

    constructor(
        private readonly _getProviderQuotationsUseCase: IUseCase<GetProviderQuotationsInputDto, ProviderQuotationsResponseDto>
    ) {}

    async execute(args: GetProviderQuotationsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: APPLICATION_CONSTANTS.AI.USER_AUTHENTICATION_REQUIRED_TO_RETRIEVE_PROVIDE_3,
            };
        }

        try {
            const result = await this._getProviderQuotationsUseCase.execute({
                providerUserId: context.userId,
                page: 1,
                limit: 10,
                status: args?.status && args.status !== APPLICATION_CONSTANTS.AI.ALL ? args.status : undefined,
            });

            return {
                total: result.total,
                counts: result.counts,
                quotations: (result.quotations || []).map((q) => ({
                    id: q.id,
                    serviceRequestId: q.serviceRequestId,
                    requestTitle: q.serviceRequestTitle || APPLICATION_CONSTANTS.AI.SERVICE_REQUEST,
                    category: q.categoryName || APPLICATION_CONSTANTS.AI.EMPTY,
                    amount: q.amount,
                    quotationType: q.quotationType,
                    status: q.status,
                    workDescription: q.workDescription || APPLICATION_CONSTANTS.AI.EMPTY,
                    estimatedDuration: q.estimatedDuration || APPLICATION_CONSTANTS.AI.EMPTY,
                    createdAt: q.createdAt,
                })),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_RETRIEVE_PROVIDER_QUOTATIONS;
            return {
                error: msg,
            };
        }
    }
}
