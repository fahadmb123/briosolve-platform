import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetMyTicketsRequestDto, UserTicketsResponseDto } from "../../../support/application/use-cases/creation/getMyTickets.useCase";

export interface GetMySupportTicketsToolArgs {
    status?: "ACTIVE" | "RESOLVED" | "ALL";
    search?: string;
}

export class GetMySupportTicketsTool implements IAgentTool<GetMySupportTicketsToolArgs> {
    readonly name = "get_my_support_tickets";
    readonly description = "Retrieves the support tickets and customer complaints created by the user, including ticket numbers, status, category, descriptions, latest updates, and resolution details.";
    readonly parameters = {
        type: "object",
        properties: {
            status: {
                type: "string",
                enum: ["ACTIVE", "RESOLVED", "ALL"],
                description: "Filter tickets by status: ACTIVE (OPEN, UNDER_REVIEW), RESOLVED (RESOLVED, CLOSED), or ALL. Defaults to ALL.",
            },
            search: {
                type: "string",
                description: "Optional keyword or ticket number search query (e.g. 'TK-XXXX').",
            },
        },
    };

    constructor(
        private readonly _getMyTicketsUseCase: IUseCase<GetMyTicketsRequestDto, UserTicketsResponseDto>
    ) {}

    async execute(args: GetMySupportTicketsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: "User authentication required to retrieve support tickets",
            };
        }

        try {
            const statusFilter = args?.status === "ALL" ? undefined : args?.status;
            const result = await this._getMyTicketsUseCase.execute({
                userId: context.userId,
                status: statusFilter,
                search: args?.search?.trim() || undefined,
                page: 1,
                limit: 15,
            });

            if (!result?.tickets || result.tickets.length === 0) {
                return {
                    message: "No support tickets found matching your request.",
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
                    description: (t.description || "").length > 200 ? (t.description || "").slice(0, 200) + "..." : (t.description || ""),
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
            const msg = error instanceof Error ? error.message : "Failed to retrieve support tickets";
            return {
                error: msg,
            };
        }
    }
}
