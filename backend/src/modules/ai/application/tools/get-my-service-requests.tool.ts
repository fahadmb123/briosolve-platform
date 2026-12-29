import type { ServiceRequestDetailsDto } from "../../../service-request/application/dtos/response/service-request.dto";
import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetCustomerServiceRequestsInputDto } from "../../../service-request/application/use-cases/queries/getCustomerServiceRequests.useCase";
import { GetCustomerRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";
import { IQuotationRepository } from "../../../quotation-submission/domain/repositories/IQuotationRepository";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetMyServiceRequestsToolArgs {
    status?: string;
}

export class GetMyServiceRequestsTool implements IAgentTool<GetMyServiceRequestsToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_MY_SERVICE_REQUESTS;
    readonly supportedRoles = [USER_ROLES.CUSTOMER] as const;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_THE_SERVICE_REQUESTS_CREATED_BY_THE_US;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            status: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.OPTIONAL_STATUS_FILTER_E_G_PENDING_OPEN_ACCEPTED,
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
                error: APPLICATION_CONSTANTS.AI.USER_AUTHENTICATION_REQUIRED_TO_RETRIEVE_SERVICE,
            };
        }

        try {
            const statusParam = args?.status === APPLICATION_CONSTANTS.AI.ALL ? undefined : args?.status;
            const result = await this._getServiceRequestsUseCase.execute({
                customerId: context.userId,
                status: statusParam,
                page: 1,
                limit: 20,
            });

            if (!result?.requests || result.requests.length === 0) {
                return {
                    message: APPLICATION_CONSTANTS.AI.NO_SERVICE_REQUESTS_FOUND_MATCHING_YOUR_REQUEST,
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
                                    (q) => q.status !== APPLICATION_CONSTANTS.AI.EXPIRED && q.status !== APPLICATION_CONSTANTS.AI.REJECTED && q.status !== APPLICATION_CONSTANTS.AI.WITHDRAWN
                                ).length;
                                expiredCount = quotes.filter((q) => q.status === APPLICATION_CONSTANTS.AI.EXPIRED).length;
                            }
                        } catch {}
                    }

                    return {
                        id: r.id,
                        title: r.title,
                        description: (r.description || APPLICATION_CONSTANTS.AI.EMPTY).length > 140 ? (r.description || APPLICATION_CONSTANTS.AI.EMPTY).slice(0, 140) + APPLICATION_CONSTANTS.AI.STR_ : (r.description || APPLICATION_CONSTANTS.AI.EMPTY),
                        status: r.status,
                        categoryName: r.category_name || r.categoryName || r.category?.name,
                        subserviceName: r.subservice_name || r.subserviceName,
                        urgency: r.urgency,
                        budget: r.budget_amount ? `₹${r.budget_amount} (${r.budget_type || APPLICATION_CONSTANTS.AI.FIXED})` : (r.budget_type || APPLICATION_CONSTANTS.AI.OPEN_BID),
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
                        createdDate: (r.created_at || r.createdAt) ? new Date(r.created_at || r.createdAt).toLocaleDateString(APPLICATION_CONSTANTS.AI.EN_US, { month: APPLICATION_CONSTANTS.AI.SHORT, day: APPLICATION_CONSTANTS.AI.NUMERIC, year: APPLICATION_CONSTANTS.AI.NUMERIC }) : undefined,
                    };
                })
            );

            return {
                total: result.total,
                requests: mappedRequests,
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_RETRIEVE_SERVICE_REQUESTS;
            return {
                error: msg,
            };
        }
    }
}
