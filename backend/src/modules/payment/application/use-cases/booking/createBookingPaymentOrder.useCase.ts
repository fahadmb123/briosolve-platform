import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IBookingRepository } from "../../../../booking/domain/repositories/IBookingRepository";
import { IRazorpayService } from "../../../domain/services/IRazorpayService";
import { CreateBookingPaymentOrderInputDto } from "../../dtos/request/create-booking-payment-order.dto";
import { CreateBookingPaymentOrderResponseDto } from "../../dtos/response/create-booking-payment-order-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class CreateBookingPaymentOrderUseCase implements IUseCase<CreateBookingPaymentOrderInputDto, CreateBookingPaymentOrderResponseDto> {
    constructor(
        private readonly _bookingRepository: IBookingRepository,
        private readonly _razorpayService: IRazorpayService
    ) {}

    async execute(input: CreateBookingPaymentOrderInputDto): Promise<CreateBookingPaymentOrderResponseDto> {
        const details = await this._bookingRepository.findDetailsById(input.bookingId);
        if (!details) {
            throw new ApplicationError(ERROR_CODES.BOOKING_NOT_FOUND, ERROR_MESSAGES.PAYMENT.BOOKING_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (details.booking.customer_id !== input.customerId) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.PAYMENT.YOU_ARE_NOT_AUTHORIZED_TO_MAKE_PAYMENT_FOR_THIS_, ERROR_KINDS.AUTHENTICATION);
        }

        if (details.booking.status !== APPLICATION_CONSTANTS.PAYMENT.PAYMENT_PENDING) {
            throw new ApplicationError(
                ERROR_CODES.INVALID_STATE,
                `Cannot pay balance for booking with status ${details.booking.status}`,
                ERROR_KINDS.VALIDATION
            );
        }

        const isFixed = details.quotationType === APPLICATION_CONSTANTS.PAYMENT.FIXED;
        const advanceAmount = isFixed
            ? Number(details.booking.total_amount || 0)
            : (details.quoteAmount
                ? Math.round(Number(details.quoteAmount) * 1.05)
                : (details.booking.advance_amount && details.booking.advance_amount > 0
                    ? Number(details.booking.advance_amount)
                    : Number(details.booking.total_amount || 0)));

        const totalAmount = Number(details.booking.total_amount || 0);
        const remainingAmount = Math.max(0, totalAmount - advanceAmount);

        if (remainingAmount <= 0) {
            throw new ApplicationError(ERROR_CODES.INVALID_AMOUNT, ERROR_MESSAGES.PAYMENT.NO_REMAINING_BALANCE_DUE_FOR_THIS_BOOKING, ERROR_KINDS.VALIDATION);
        }

        const amountInPaise = Math.round(remainingAmount * 100);

        const order = await this._razorpayService.createOrder({
            amountInPaise,
            currency: APPLICATION_CONSTANTS.PAYMENT.INR,
            receipt: `rcpt_bk_${details.booking.id.slice(0, 8)}_${Date.now().toString().slice(-4)}`,
            notes: {
                bookingId: details.booking.id,
                customerId: input.customerId,
                remainingAmount: String(remainingAmount),
                totalAmount: String(totalAmount)
            }
        });

        const keyId = this._razorpayService.getKeyId();

        return {
            orderId: order.id,
            amount: remainingAmount,
            currency: APPLICATION_CONSTANTS.PAYMENT.INR,
            keyId,
            bookingId: details.booking.id
        };
    }
}
