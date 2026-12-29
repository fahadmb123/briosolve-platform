import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { AcceptQuotationInputDto } from "../../../quotation-submission/application/dtos/request/accept-quotation.dto";
import { AcceptQuotationResponseDto } from "../../../quotation-submission/application/dtos/response/accept-quotation-response.dto";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface AcceptQuotationToolArgs {
    quotationId: string;
    serviceRequestId?: string;
}

export class AcceptQuotationTool implements IAgentTool<AcceptQuotationToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.ACCEPT_QUOTATION;
    readonly description = APPLICATION_CONSTANTS.AI.ACCEPTS_A_PROVIDER_S_QUOTATION_FOR_A_SERVICE_REQ;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            quotationId: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.THE_UNIQUE_ID_OF_THE_QUOTATION_TO_ACCEPT,
            },
            serviceRequestId: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.OPTIONAL_ID_OF_THE_SERVICE_REQUEST_THE_QUOTATION,
            },
        },
        required: [APPLICATION_CONSTANTS.AI.QUOTATIONID],
    };

    constructor(
        private readonly _acceptQuotationUseCase: IUseCase<AcceptQuotationInputDto, AcceptQuotationResponseDto>
    ) {}

    async execute(args: AcceptQuotationToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: APPLICATION_CONSTANTS.AI.USER_AUTHENTICATION_REQUIRED_TO_ACCEPT_A_QUOTATI,
            };
        }

        if (!args?.quotationId) {
            return {
                error: APPLICATION_CONSTANTS.AI.QUOTATIONID_IS_REQUIRED_TO_ACCEPT_A_QUOTATION,
            };
        }

        try {
            const result = await this._acceptQuotationUseCase.execute({
                quotationId: args.quotationId,
                customerUserId: context.userId,
            });

            return {
                success: true,
                quotationId: result.id,
                status: result.status,
                serviceRequestId: result.serviceRequestId,
                message: APPLICATION_CONSTANTS.AI.THE_QUOTATION_HAS_BEEN_SUCCESSFULLY_ACCEPTED_COM,
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_ACCEPT_QUOTATION;
            return {
                error: msg,
            };
        }
    }
}
