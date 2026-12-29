import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IBookingRepository } from "../../../domain/repositories/IBookingRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { CreateBookingInputDto } from "../../dtos/request/create-booking.dto";
import { BookingResponseDto } from "../../dtos/response/booking-response.dto";
import { BookingMapper } from "../../mappers/booking.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class CreateBookingUseCase implements IUseCase<CreateBookingInputDto, BookingResponseDto> {
    constructor(
        private readonly _bookingRepository: IBookingRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: CreateBookingInputDto): Promise<BookingResponseDto> {
        const existingBooking = await this._bookingRepository.findByQuotationId(input.quotationId);
        if (existingBooking) {
            const existingDetails = await this._bookingRepository.findDetailsById(existingBooking.id);
            return BookingMapper.toResponseDto(existingDetails || existingBooking);
        }

        const createRepoDto = BookingMapper.fromInputToCreateRepoDto(input);
        const booking = await this._bookingRepository.create(createRepoDto);

        if (!booking) {
            throw new ApplicationError(ERROR_CODES.BOOKING_CREATION_FAILED, ERROR_MESSAGES.BOOKING.FAILED_TO_CREATE_BOOKING, ERROR_KINDS.INTERNAL);
        }

        const details = await this._bookingRepository.findDetailsById(booking.id);
        const responseData = details || booking;

        if (this._createNotificationUseCase) {
            let providerUserId: string | null = null;
            const profile = await this._providerRepository.findById(input.providerId);
            if (profile) {
                providerUserId = profile.user_id;
            }

            if (providerUserId) {
                await this._createNotificationUseCase.execute({
                    recipientId: providerUserId,
                    type: APPLICATION_CONSTANTS.BOOKING.BOOKING_CREATED,
                    title: APPLICATION_CONSTANTS.BOOKING.NEW_BOOKING_CONFIRMED,
                    title_code: APPLICATION_CONSTANTS.BOOKING.BOOKING_CREATED,
                    message: `New booking #${booking.booking_number} confirmed for "${details?.serviceRequestTitle || APPLICATION_CONSTANTS.BOOKING.SERVICE_REQUEST}". Customer: ${details?.customerName || APPLICATION_CONSTANTS.BOOKING.CUSTOMER}. Amount: ₹${booking.total_amount}.`
                }).catch(() => null);
            }

            await this._createNotificationUseCase.execute({
                recipientId: input.customerId,
                type: APPLICATION_CONSTANTS.BOOKING.BOOKING_CONFIRMED,
                title: APPLICATION_CONSTANTS.BOOKING.BOOKING_CONFIRMED_2,
                title_code: APPLICATION_CONSTANTS.BOOKING.BOOKING_CONFIRMED,
                message: `Payment successful! Your booking #${booking.booking_number} with ${details?.providerBusinessName || details?.providerName || APPLICATION_CONSTANTS.BOOKING.SERVICE_PROVIDER} is confirmed with 15-day service warranty.`
            }).catch(() => null);
        }

        return BookingMapper.toResponseDto(responseData);
    }
}
