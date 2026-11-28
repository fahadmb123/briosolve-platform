import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { AcceptQuotationInputDto } from "../../../quotation-submission/application/dtos/request/accept-quotation.dto";
import { AcceptQuotationResponseDto } from "../../../quotation-submission/application/dtos/response/accept-quotation-response.dto";

export interface AcceptQuotationToolArgs {
    quotationId: string;
    serviceRequestId?: string;
}

export class AcceptQuotationTool implements IAgentTool<AcceptQuotationToolArgs> {
    readonly name = "accept_quotation";
    readonly description = "Accepts a provider's quotation for a service request on behalf of the customer. Assigns the provider, marks the quotation as ACCEPTED, rejects competing pending quotations, and updates the service request status. ONLY call this when the customer explicitly confirmed they want to accept the quotation.";
    readonly parameters = {
        type: "object",
        properties: {
            quotationId: {
                type: "string",
                description: "The unique ID of the quotation to accept",
            },
            serviceRequestId: {
                type: "string",
                description: "Optional ID of the service request the quotation belongs to",
            },
        },
        required: ["quotationId"],
    };

    constructor(
        private readonly _acceptQuotationUseCase: IUseCase<AcceptQuotationInputDto, AcceptQuotationResponseDto>
    ) {}

    async execute(args: AcceptQuotationToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: "User authentication required to accept a quotation",
            };
        }

        if (!args?.quotationId) {
            return {
                error: "quotationId is required to accept a quotation",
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
                message: "The quotation has been successfully accepted! Competing quotations were rejected and the service request is now accepted.",
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Failed to accept quotation";
            return {
                error: msg,
            };
        }
    }
}
