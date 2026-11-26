import { z } from "zod";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { CompareQuotationsUseCase } from "../use-cases/compareQuotations.useCase";

const compareQuotationsParametersSchema = z.object({
    serviceRequestId: z.string().describe("The ID of the service request to compare provider quotations for"),
    topN: z.number().optional().describe("Top number of quotes to rank (default is 3)"),
});

export type CompareQuotationsToolArgs = z.infer<typeof compareQuotationsParametersSchema>;

export class CompareQuotationsTool implements IAgentTool<CompareQuotationsToolArgs> {
    readonly name = "compare_quotations";
    readonly description = "Compares, analyzes, and ranks quotations submitted by providers for a service request. Provides winner recommendation, pros, cons, and scoring.";
    readonly parameters = compareQuotationsParametersSchema;

    constructor(
        private readonly _compareQuotationsUseCase: CompareQuotationsUseCase,
        private readonly _userId: string,
        private readonly _defaultServiceRequestId?: string
    ) {}

    async execute(args: CompareQuotationsToolArgs): Promise<unknown> {
        const targetRequestId = args.serviceRequestId || this._defaultServiceRequestId;
        if (!targetRequestId) {
            return {
                error: "serviceRequestId is required to compare quotations",
            };
        }

        return await this._compareQuotationsUseCase.execute({
            userId: this._userId,
            serviceRequestId: targetRequestId,
            topN: args.topN ?? 3,
        });
    }
}
