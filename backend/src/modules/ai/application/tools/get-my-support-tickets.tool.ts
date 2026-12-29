import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetMyTicketsRequestDto, UserTicketsResponseDto } from "../../../support/application/use-cases/creation/getMyTickets.useCase";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetMySupportTicketsToolArgs {
    status?: "ACTIVE" | "RESOLVED" | "ALL";
    search?: string;
}

export class GetMySupportTicketsTool implements IAgentTool<GetMySupportTicketsToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_MY_SUPPORT_TICKETS;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_THE_SUPPORT_TICKETS_AND_CUSTOMER_COMPL;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            status: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                enum: [APPLICATION_CONSTANTS.AI.ACTIVE, APPLICATION_CONSTANTS.AI.RESOLVED, APPLICATION_CONSTANTS.AI.ALL],
                description: APPLICATION_CONSTANTS.AI.FILTER_TICKETS_BY_STATUS_ACTIVE_OPEN_UNDER_REVIE,
            },
            search: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.OPTIONAL_KEYWORD_OR_TICKET_NUMBER_SEARCH_QUERY_E,
            },
        },
    };

    constructor(
        private readonly _getMyTicketsUseCase: IUseCase<GetMyTicketsRequestDto, UserTicketsResponseDto>
    ) {}

    async execute(args: GetMySupportTicketsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: APPLICATION_CONSTANTS.AI.USER_AUTHENTICATION_REQUIRED_TO_RETRIEVE_SUPPORT,
            };
        }

        try {
            const statusFilter = args?.status === APPLICATION_CONSTANTS.AI.ALL ? undefined : args?.status;
            const result = await this._getMyTicketsUseCase.execute({
                userId: context.userId,
                status: statusFilter,
                search: args?.search?.trim() || undefined,
                page: 1,
                limit: 15,
            });

            if (!result?.tickets || result.tickets.length === 0) {
                return {
                    message: APPLICATION_CONSTANTS.AI.NO_SUPPORT_TICKETS_FOUND_MATCHING_YOUR_REQUEST,
                    counts: result?.counts || { all: 0, active: 0, resolved: 0 },
                    tickets: [],
                };
            }

            return {
                total: result.total,
                counts: result.counts,
                tickets: result.tickets.map((t) => ({
                    ticketNumber: t.ticketNumber,
                    subject: t.subject,
                    category: t.categoryLabel || t.category,
                    status: t.status,
                    description: (t.description || APPLICATION_CONSTANTS.AI.EMPTY).length > 200 ? (t.description || APPLICATION_CONSTANTS.AI.EMPTY).slice(0, 200) + APPLICATION_CONSTANTS.AI.STR_ : (t.description || APPLICATION_CONSTANTS.AI.EMPTY),
                    bookingNumber: t.bookingNumber || undefined,
                    serviceTitle: t.serviceTitle || undefined,
                    resolutionNote: t.resolutionNote || undefined,
                    settlementDecision: t.settlementDecision || undefined,
                    latestUpdate: t.messages && t.messages.length > 0 ? {
                        author: t.messages[t.messages.length - 1].authorName || t.messages[t.messages.length - 1].authorRole,
                        message: t.messages[t.messages.length - 1].message,
                        date: t.messages[t.messages.length - 1].createdAt,
                    } : undefined,
                    createdAt: t.createdAt,
                    updatedAt: t.updatedAt,
                })),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_RETRIEVE_SUPPORT_TICKETS;
            return {
                error: msg,
            };
        }
    }
}
