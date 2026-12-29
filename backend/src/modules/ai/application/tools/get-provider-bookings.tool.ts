import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetProviderBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { ProviderBookingsResponseDto } from "../../../booking/application/dtos/response/provider-bookings-response.dto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface GetProviderBookingsToolArgs {
    status?: string;
}

export class GetProviderBookingsTool implements IAgentTool<GetProviderBookingsToolArgs> {
    readonly name = APPLICATION_CONSTANTS.AI.GET_PROVIDER_BOOKINGS;
    readonly supportedRoles = [USER_ROLES.PROVIDER] as const;
    readonly description = APPLICATION_CONSTANTS.AI.RETRIEVES_ASSIGNED_CUSTOMER_BOOKINGS_AND_SERVICE;
    readonly parameters = {
        type: APPLICATION_CONSTANTS.AI.OBJECT,
        properties: {
            status: {
                type: APPLICATION_CONSTANTS.AI.STRING,
                description: APPLICATION_CONSTANTS.AI.OPTIONAL_FILTER_BY_STATUS_CONFIRMED_EN_ROUTE_IN_,
            },
        },
    };

    constructor(
        private readonly _getProviderBookingsUseCase: IUseCase<GetProviderBookingsInputDto, ProviderBookingsResponseDto>
    ) {}

    async execute(args: GetProviderBookingsToolArgs, context: ToolExecutionContext): Promise<unknown> {
        if (!context?.userId) {
            return {
                error: APPLICATION_CONSTANTS.AI.USER_AUTHENTICATION_REQUIRED_TO_RETRIEVE_PROVIDE,
            };
        }

        try {
            const result = await this._getProviderBookingsUseCase.execute({
                providerId: context.userId,
                page: 1,
                limit: 10,
                status: args?.status && args.status !== APPLICATION_CONSTANTS.AI.ALL ? args.status : undefined,
            });

            return {
                total: result.total,
                counts: result.counts,
                bookings: (result.bookings || []).map((b) => ({
                    id: b.id,
                    bookingNumber: b.bookingNumber,
                    serviceTitle: b.serviceRequestTitle || b.categoryName || APPLICATION_CONSTANTS.AI.SERVICE_BOOKING,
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
            const msg = error instanceof Error ? error.message : APPLICATION_CONSTANTS.AI.FAILED_TO_RETRIEVE_PROVIDER_BOOKINGS;
            return {
                error: msg,
            };
        }
    }
}
