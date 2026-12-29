import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetCustomerBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { CustomerBookingsResponseDto } from "../../../booking/application/dtos/response/customer-bookings-response.dto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetMyBookingsToolArgs {
    status?: "ACTIVE" | "COMPLETED" | "ALL";
}

export class GetMyBookingsTool implements IAgentTool<GetMyBookingsToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_MY_BOOKINGS;
    readonly supportedRoles = [USER_ROLES.CUSTOMER] as const;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_THE_USER_S_ACTIVE_AND_PAST_SERVICE_BOO;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            status: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                enum: [APPLICATION_CONSTANTS.AI.ACTIVE, APPLICATION_CONSTANTS.AI.COMPLETED, APPLICATION_CONSTANTS.AI.ALL],
                description: APPLICATION_CONSTANTS.AI.FILTER_BOOKINGS_BY_STATUS_ACTIVE_COMPLETED_OR_AL,
            },
        },
    };

    constructor(
        private readonly _getUserBookingsUseCase: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>
    ) {}

    async execute(args: GetMyBookingsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: APPLICATION_CONSTANTS.AI.USER_AUTHENTICATION_REQUIRED_TO_RETRIEVE_BOOKING,
            };
        }

        try {
            const statusFilter = args?.status === APPLICATION_CONSTANTS.AI.ALL ? undefined : args?.status;
            const result = await this._getUserBookingsUseCase.execute({
                customerId: context.userId,
                status: statusFilter,
                page: 1,
                limit: 10,
            });

            if (!result?.bookings || result.bookings.length === 0) {
                return {
                    message: APPLICATION_CONSTANTS.AI.NO_BOOKINGS_FOUND_MATCHING_YOUR_REQUEST,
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
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_RETRIEVE_BOOKINGS;
            return {
                error: msg,
            };
        }
    }
}
