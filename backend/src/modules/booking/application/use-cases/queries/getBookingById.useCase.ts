import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IBookingRepository } from "../../../domain/repositories/IBookingRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { GetBookingByIdInputDto } from "../../dtos/request/get-booking.dto";
import { BookingResponseDto } from "../../dtos/response/booking-response.dto";
import { BookingMapper, calculateCancellationPolicy } from "../../mappers/booking.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class GetBookingByIdUseCase implements IUseCase<GetBookingByIdInputDto, BookingResponseDto> {
    constructor(
        private readonly _bookingRepository: IBookingRepository,
        private readonly _providerRepository: IProviderRepository
    ) {}

    async execute(input: GetBookingByIdInputDto): Promise<BookingResponseDto> {
        const details = await this._bookingRepository.findDetailsById(input.bookingId);
        if (!details) {
            throw new ApplicationError(ERROR_CODES.BOOKING_NOT_FOUND, ERROR_MESSAGES.BOOKING.BOOKING_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const providerProfile = await this._providerRepository.findProfileByUserId(input.userId);

        const isCustomer = details.booking.customer_id === input.userId;
        const isProvider = Boolean(providerProfile && providerProfile.id === details.booking.provider_id);

        if (!isCustomer && !isProvider) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.BOOKING.YOU_ARE_NOT_AUTHORIZED_TO_VIEW_THIS_BOOKING, ERROR_KINDS.AUTHENTICATION);
        }

        const role = isCustomer ? USER_ROLES.CUSTOMER : USER_ROLES.PROVIDER;
        let cancellationsUsed = 0;
        if (isCustomer) {
            cancellationsUsed = await this._bookingRepository.countCustomerCancellations(input.userId);
        } else {
            cancellationsUsed = await this._bookingRepository.countProviderCancellations(details.booking.provider_id);
        }

        const advanceAmount = details.booking.advance_amount && details.booking.advance_amount > 0
            ? details.booking.advance_amount
            : details.booking.total_amount;

        details.providerCancellationsCount = cancellationsUsed;
        details.maxAllowedCancellations = 2;
        details.cancellationPolicy = calculateCancellationPolicy({
            role,
            status: details.booking.status,
            quotationType: details.quotationType,
            advancePaid: advanceAmount,
            cancellationsUsed,
            maxAllowedCancellations: 2
        });

        return BookingMapper.toResponseDto(details);
    }
}
