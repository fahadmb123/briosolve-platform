import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IBookingRepository } from "../../../../booking/domain/repositories/IBookingRepository";
import { IServiceRequestRepository } from "../../../../service-request/domain/repositories/IServiceRequestRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { IRazorpayService } from "../../../domain/services/IRazorpayService";
import { VerifyBookingPaymentInputDto } from "../../dtos/request/verify-booking-payment.dto";
import { VerifyBookingPaymentResponseDto } from "../../dtos/response/verify-booking-payment-response.dto";
import { BookingStatusHistoryItem } from "../../../../booking/application/dtos/response/booking-response.dto";
import { WalletResponseDto } from "../../../../wallet/application/dtos/response/wallet-response.dto";
import type { CreditWalletInputDto } from "../../../../wallet/application/dtos/request/credit-wallet.dto";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class VerifyBookingPaymentUseCase implements IUseCase<VerifyBookingPaymentInputDto, VerifyBookingPaymentResponseDto> {
    constructor(
        private readonly _bookingRepository: IBookingRepository,
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _razorpayService: IRazorpayService,
        private readonly _creditWalletUseCase?: IUseCase<CreditWalletInputDto, WalletResponseDto>,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: VerifyBookingPaymentInputDto): Promise<VerifyBookingPaymentResponseDto> {
        const isValid = this._razorpayService.verifySignature(
            input.razorpayOrderId,
            input.razorpayPaymentId,
            input.razorpaySignature
        );

        if (!isValid) {
            throw new ApplicationError(ERROR_CODES.INVALID_SIGNATURE, ERROR_MESSAGES.PAYMENT.PAYMENT_VERIFICATION_FAILED_INVALID_SIGNATURE, ERROR_KINDS.VALIDATION);
        }

        const details = await this._bookingRepository.findDetailsById(input.bookingId);
        if (!details) {
            throw new ApplicationError(ERROR_CODES.BOOKING_NOT_FOUND, ERROR_MESSAGES.PAYMENT.BOOKING_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (details.booking.customer_id !== input.customerId) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.PAYMENT.YOU_ARE_NOT_AUTHORIZED_FOR_THIS_PAYMENT, ERROR_KINDS.AUTHENTICATION);
        }

        if (details.booking.status !== APPLICATION_CONSTANTS.PAYMENT.PAYMENT_PENDING) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, `Booking is not awaiting payment (current: ${details.booking.status})`, ERROR_KINDS.VALIDATION);
        }

        let history: BookingStatusHistoryItem[] = [];
        if (details.booking.notes) {
            try {
                const parsed = JSON.parse(details.booking.notes);
                if (Array.isArray(parsed)) {
                    history = parsed;
                } else if (typeof parsed === "object" && parsed !== null) {
                    history = [parsed];
                }
            } catch {
                if (details.booking.notes.trim()) {
                    history = [{
                        status: details.booking.status,
                        note: details.booking.notes,
                        timestamp: details.booking.updated_at.toISOString(),
                        authorName: null
                    }];
                }
            }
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

        history.push({
            status: APPLICATION_CONSTANTS.PAYMENT.COMPLETED,
            note: `Remaining balance of ₹${remainingAmount.toLocaleString(APPLICATION_CONSTANTS.PAYMENT.EN_IN)} paid via Razorpay (Payment ID: ${input.razorpayPaymentId}).`,
            timestamp: new Date().toISOString(),
            authorName: APPLICATION_CONSTANTS.PAYMENT.CUSTOMER
        });

        const updated = await this._bookingRepository.update(details.booking.id, {
            status: APPLICATION_CONSTANTS.PAYMENT.COMPLETED,
            paymentStatus: APPLICATION_CONSTANTS.PAYMENT.PAID,
            notes: JSON.stringify(history)
        });

        if (!updated) {
            throw new ApplicationError(ERROR_CODES.UPDATE_FAILED, ERROR_MESSAGES.PAYMENT.FAILED_TO_UPDATE_BOOKING_STATUS, ERROR_KINDS.INTERNAL);
        }

        await this._serviceRequestRepository.updateStatus(details.booking.service_request_id, APPLICATION_CONSTANTS.PAYMENT.COMPLETED).catch(() => null);
        await this._providerRepository.incrementCompletedJobs(details.booking.provider_id).catch(() => null);

        if (this._creditWalletUseCase) {
            const profile = await this._providerRepository.findById(details.booking.provider_id);
            if (profile && profile.user_id) {
                const finalTotal = details.booking.total_amount;
                const customerPlatformFee = Number(details.booking.platform_fee || 0);
                const baseAmount = customerPlatformFee > 0
                    ? Math.max(0, finalTotal - customerPlatformFee)
                    : (details.quoteAmount && finalTotal <= Number(details.quoteAmount) * 1.06
                        ? Number(details.quoteAmount)
                        : Math.round(finalTotal / 1.05));
                const providerCommission = Math.round(baseAmount * 0.05);
                const earnings = Math.max(0, baseAmount - providerCommission);
                if (earnings > 0) {
                    await this._creditWalletUseCase.execute({
                        userId: profile.user_id,
                        amount: earnings,
                        category: APPLICATION_CONSTANTS.PAYMENT.EARNINGS,
                        bookingId: details.booking.id,
                        description: `Earnings for completed booking #${details.booking.booking_number} (net of 5% platform commission)`,
                        referenceId: details.booking.booking_number
                    }).catch(() => null);
                }
            }
        }

        if (this._createNotificationUseCase) {
            const profile = await this._providerRepository.findById(details.booking.provider_id);
            if (profile) {
                await this._createNotificationUseCase.execute({
                    recipientId: profile.user_id,
                    type: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CONFIRMED,
                    title: APPLICATION_CONSTANTS.PAYMENT.BOOKING_BALANCE_SETTLED_COMPLETED,
                    title_code: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CONFIRMED,
                    message: `Customer paid the remaining balance of ₹${remainingAmount.toLocaleString(APPLICATION_CONSTANTS.PAYMENT.EN_IN)}. Booking #${details.booking.booking_number} is completed and earnings are credited to your wallet.`
                }).catch(() => null);
            }

            await this._createNotificationUseCase.execute({
                recipientId: input.customerId,
                type: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CONFIRMED,
                title: APPLICATION_CONSTANTS.PAYMENT.BOOKING_COMPLETED,
                title_code: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CONFIRMED,
                message: `Payment of ₹${remainingAmount.toLocaleString(APPLICATION_CONSTANTS.PAYMENT.EN_IN)} successful. Booking #${details.booking.booking_number} is now marked as Completed.`
            }).catch(() => null);
        }

        return {
            success: true,
            bookingId: details.booking.id,
            status: APPLICATION_CONSTANTS.PAYMENT.COMPLETED,
            paymentStatus: APPLICATION_CONSTANTS.PAYMENT.PAID
        };
    }
}
