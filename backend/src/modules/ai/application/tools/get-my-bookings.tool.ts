import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetCustomerBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { CustomerBookingsResponseDto } from "../../../booking/application/dtos/response/customer-bookings-response.dto";

export interface GetMyBookingsToolArgs {
    status?: "ACTIVE" | "COMPLETED" | "ALL";
}

export class GetMyBookingsTool implements IAgentTool<GetMyBookingsToolArgs> {
    readonly name = "get_my_bookings";
    readonly supportedRoles = ["CUSTOMER"] as const;
    readonly description = "Retrieves the user's active and past service bookings.";
    readonly parameters = {
        type: "object",
        properties: {
            status: {
                type: "string",
                enum: ["ACTIVE", "COMPLETED", "ALL"],
                description: "Filter bookings by status: ACTIVE, COMPLETED, or ALL",
            },
        },
    };

    constructor(
        private readonly _getUserBookingsUseCase: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>
    ) {}

    async execute(args: GetMyBookingsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: "User authentication required to retrieve bookings",
            };
        }

        try {
            const statusFilter = args?.status === "ALL" ? undefined : args?.status;
            const result = await this._getUserBookingsUseCase.execute({
                customerId: context.userId,
                status: statusFilter,
                page: 1,
                limit: 10,
            });

            if (!result?.bookings || result.bookings.length === 0) {
                return {
                    message: "No bookings found matching your request.",
                    bookings: [],
                };
            }

            return {
                total: result.total,
                bookings: result.bookings.map((b) => ({
                    id: b.id,
                    bookingNumber: b.bookingNumber,
                    serviceRequestTitle: b.serviceRequestTitle,
                    categoryName: b.categoryName,
                    providerName: b.providerBusinessName || b.providerName,
                    providerPhone: b.providerPhone,
                    status: b.status,
                    paymentStatus: b.paymentStatus,
                    totalAmount: `₹${b.totalAmount}`,
                    advanceAmount: b.advanceAmount ? `₹${b.advanceAmount}` : undefined,
                    remainingAmount: b.remainingAmount ? `₹${b.remainingAmount}` : undefined,
                    scheduledDate: b.scheduledDate,
                    scheduledTime: b.scheduledTime,
                    address: b.addressText,
                    notes: b.notes,
                    createdAt: b.createdAt,
                })),
            };
        } catch (error) {
            const msg = error instanceof Error ? error.message : "Failed to retrieve bookings";
            return {
                error: msg,
            };
        }
    }
}
