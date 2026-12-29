import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { CompareQuotationsUseCase } from "../use-cases/insights/compareQuotations.useCase";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface CompareQuotationsToolArgs {
    serviceRequestId?: string;
    topN?: number;
}

export class CompareQuotationsTool implements IAgentTool<CompareQuotationsToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.COMPARE_QUOTATIONS;
    readonly supportedRoles = [USER_ROLES.CUSTOMER] as const;
    readonly description = APPLICATION_CONSTANTS.AI.COMPARES_ANALYZES_AND_RANKS_QUOTATIONS_SUBMITTED;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            serviceRequestId: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.THE_ID_OF_THE_SERVICE_REQUEST_TO_COMPARE_PROVIDE,
            },
            topN: {
                type: APPLICATION_CONSTANTS.AI.NUMBER,
                description: APPLICATION_CONSTANTS.AI.TOP_NUMBER_OF_QUOTES_TO_RANK_DEFAULT_IS_3,
            },
        },
        required: [APPLICATION_CONSTANTS.AI.SERVICEREQUESTID],
    };

    constructor(
        private readonly _compareQuotationsUseCase: CompareQuotationsUseCase
    ) {}

    async execute(args: CompareQuotationsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        const targetRequestId = args?.serviceRequestId || context?.serviceRequestId;
        if (!targetRequestId) {
            return {
                error: APPLICATION_CONSTANTS.AI.SERVICEREQUESTID_IS_REQUIRED_TO_COMPARE_QUOTATIO,
            };
        }

        return await this._compareQuotationsUseCase.execute({
            userId: context.userId,
            serviceRequestId: targetRequestId,
            topN: args?.topN ?? 3,
        });
    }
}
