import type { ServiceRequestDetailsDto } from "../../../service-request/application/dtos/response/service-request.dto";
import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetCustomerServiceRequestsInputDto } from "../../../service-request/application/use-cases/queries/getCustomerServiceRequests.useCase";
import { GetCustomerRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";
import { IQuotationRepository } from "../../../quotation-submission/domain/repositories/IQuotationRepository";

export interface GetMyServiceRequestsToolArgs {
    status?: string;
}

export class GetMyServiceRequestsTool implements IAgentTool<GetMyServiceRequestsToolArgs> {
    readonly name = "get_my_service_requests";
    readonly supportedRoles = ["CUSTOMER"] as const;
    readonly description = "Retrieves the service requests created by the user.";
    readonly parameters = {
        type: "object",
        properties: {
            status: {
                type: "string",
                description: "Optional status filter (e.g., PENDING, OPEN, ACCEPTED, COMPLETED). Leave undefined or pass 'ALL' to retrieve all requests across every status.",
            },
        },
    };

    constructor(
        private readonly _getServiceRequestsUseCase: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
        private readonly _quotationRepository?: IQuotationRepository
    ) {}

    async execute(args: GetMyServiceRequestsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: "User authentication required to retrieve service requests",
            };
        }

        try {
            const statusParam = args?.status === "ALL" ? undefined : args?.status;
            const result = await this._getServiceRequestsUseCase.execute({
                customerId: context.userId,
                status: statusParam,
                page: 1,
                limit: 20,
            });

            if (!result?.requests || result.requests.length === 0) {
                return {
                    message: "No service requests found matching your request.",
                    requests: [],
                };
            }

            const mappedRequests = await Promise.all(
                result.requests.map(async (r: ServiceRequestDetailsDto & { categoryName?: string; subserviceName?: string; category?: { name?: string }; address?: { area?: string; city?: string }; createdAt?: Date | string }) => {
                    let activeCount = 0;
                    let expiredCount = 0;
                    let totalQuotes = r.quotations_count ?? 0;

                    if (this._quotationRepository && r.id) {
                        try {
                            const quotes = await this._quotationRepository.findByServiceRequestId(r.id);
                            if (Array.isArray(quotes)) {
                                totalQuotes = quotes.length;
                                activeCount = quotes.filter(
                                    (q) => q.status !== "EXPIRED" && q.status !== "REJECTED" && q.status !== "WITHDRAWN"
                                ).length;
                                expiredCount = quotes.filter((q) => q.status === "EXPIRED").length;
                            }
                        } catch {}
                    }

                    return {
                        id: r.id,
                        title: r.title,
                        description: (r.description || "").length > 140 ? (r.description || "").slice(0, 140) + "..." : (r.description || ""),
                        status: r.status,
                        categoryName: r.category_name || r.categoryName || r.category?.name,
                        subserviceName: r.subservice_name || r.subserviceName,
                        urgency: r.urgency,
                        budget: r.budget_amount ? `₹${r.budget_amount} (${r.budget_type || "FIXED"})` : (r.budget_type || "Open bid"),
                        quotationsCount: totalQuotes,
                        activeQuotationsCount: activeCount,
                        expiredQuotationsCount: expiredCount,
                        city: r.address_details?.city || r.address?.city,
                        area: r.address_details?.area || r.address?.area,
                        booking: r.latest_booking ? {
                            bookingNumber: r.latest_booking.booking_number,
                            status: r.latest_booking.status,
                        } : null,
                        createdAt: r.created_at || r.createdAt,
                        createdDate: (r.created_at || r.createdAt) ? new Date(r.created_at || r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : undefined,
                    };
                })
            );

            return {
                total: result.total,
                requests: mappedRequests,
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Failed to retrieve service requests";
            return {
                error: msg,
            };
        }
    }
}
