import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { CompareQuotationsUseCase } from "../use-cases/compareQuotations.useCase";

export interface CompareQuotationsToolArgs {
    serviceRequestId?: string;
    topN?: number;
}

export class CompareQuotationsTool implements IAgentTool<CompareQuotationsToolArgs> {
    readonly name = "compare_quotations";
    readonly description = "Compares, analyzes, and ranks quotations submitted by providers for a service request. Provides winner recommendation, pros, cons, and scoring.";
    readonly parameters = {
        type: "object",
        properties: {
            serviceRequestId: {
                type: "string",
                description: "The ID of the service request to compare provider quotations for",
            },
            topN: {
                type: "number",
                description: "Top number of quotes to rank (default is 3)",
            },
        },
        required: ["serviceRequestId"],
    };

    constructor(
        private readonly _compareQuotationsUseCase: CompareQuotationsUseCase,
        private readonly _defaultServiceRequestId?: string
    ) {}

    async execute(args: CompareQuotationsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        const targetRequestId = args?.serviceRequestId || this._defaultServiceRequestId;
        if (!targetRequestId) {
            return {
                error: "serviceRequestId is required to compare quotations",
            };
        }

        return await this._compareQuotationsUseCase.execute({
            userId: context.userId,
            serviceRequestId: targetRequestId,
            topN: args?.topN ?? 3,
        });
    }
}
