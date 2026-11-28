import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetProviderQuotationsInputDto } from "../../../quotation-submission/application/dtos/request/get-provider-quotations.dto";
import { ProviderQuotationsResponseDto } from "../../../quotation-submission/application/dtos/response/provider-quotations-response.dto";

export interface GetProviderQuotationsToolArgs {
    status?: string;
}

export class GetProviderQuotationsTool implements IAgentTool<GetProviderQuotationsToolArgs> {
    readonly name = "get_provider_quotations";
    readonly supportedRoles = ["PROVIDER"] as const;
    readonly description = "Retrieves quotations and bids submitted by this provider for customer service requests, including pending, accepted, rejected, or expired bids.";
    readonly parameters = {
        type: "object",
        properties: {
            status: {
                type: "string",
                description: "Optional filter by quotation status: 'PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', or 'ALL'",
            },
        },
    };

    constructor(
        private readonly _getProviderQuotationsUseCase: IUseCase<GetProviderQuotationsInputDto, ProviderQuotationsResponseDto>
    ) {}

    async execute(args: GetProviderQuotationsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: "User authentication required to retrieve provider quotations",
            };
        }

        try {
            const result = await this._getProviderQuotationsUseCase.execute({
                providerUserId: context.userId,
                page: 1,
                limit: 10,
                status: args?.status && args.status !== "ALL" ? args.status : undefined,
            });

            return {
                total: result.total,
                counts: result.counts,
                quotations: (result.quotations || []).map((q) => ({
                    id: q.id,
                    serviceRequestId: q.serviceRequestId,
                    requestTitle: q.serviceRequestTitle || "Service Request",
                    category: q.categoryName || "",
                    amount: q.amount,
                    quotationType: q.quotationType,
                    status: q.status,
                    workDescription: q.workDescription || "",
                    estimatedDuration: q.estimatedDuration || "",
                    createdAt: q.createdAt,
                })),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Failed to retrieve provider quotations";
            return {
                error: msg,
            };
        }
    }
}
