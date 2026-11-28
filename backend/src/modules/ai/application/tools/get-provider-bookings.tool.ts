import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetProviderBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { ProviderBookingsResponseDto } from "../../../booking/application/dtos/response/provider-bookings-response.dto";

export interface GetProviderBookingsToolArgs {
    status?: string;
}

export class GetProviderBookingsTool implements IAgentTool<GetProviderBookingsToolArgs> {
    readonly name = "get_provider_bookings";
    readonly supportedRoles = ["PROVIDER"] as const;
    readonly description = "Retrieves assigned customer bookings and service jobs for this provider, including upcoming schedule, customer details, and job statuses.";
    readonly parameters = {
        type: "object",
        properties: {
            status: {
                type: "string",
                description: "Optional filter by status: 'CONFIRMED', 'EN_ROUTE', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', or 'ALL'",
            },
        },
    };

    constructor(
        private readonly _getProviderBookingsUseCase: IUseCase<GetProviderBookingsInputDto, ProviderBookingsResponseDto>
    ) {}

    async execute(args: GetProviderBookingsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: "User authentication required to retrieve provider bookings",
            };
        }

        try {
            const result = await this._getProviderBookingsUseCase.execute({
                providerId: context.userId,
                page: 1,
                limit: 10,
                status: args?.status && args.status !== "ALL" ? args.status : undefined,
            });

            return {
                total: result.total,
                counts: result.counts,
                bookings: (result.bookings || []).map((b) => ({
                    id: b.id,
                    bookingNumber: b.bookingNumber,
                    serviceTitle: b.serviceRequestTitle || b.categoryName || "Service Booking",
                    status: b.status,
                    scheduledDate: b.scheduledDate,
                    scheduledTime: b.scheduledTime,
                    totalAmount: b.totalAmount,
                    customerName: b.customerName,
                    customerPhone: b.customerPhone,
                    address: b.addressText,
                })),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Failed to retrieve provider bookings";
            return {
                error: msg,
            };
        }
    }
}
