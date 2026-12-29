import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IBookingRepository } from "../../../domain/repositories/IBookingRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { UpdateBookingStatusInputDto } from "../../dtos/request/update-booking-status.dto";
import { BookingResponseDto, BookingStatusHistoryItem } from "../../dtos/response/booking-response.dto";
import { BookingMapper, BookingStatusToTitle, calculateCancellationPolicy } from "../../mappers/booking.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { IServiceRequestRepository } from "../../../../service-request/domain/repositories/IServiceRequestRepository";
import { IQuotationRepository } from "../../../../quotation-submission/domain/repositories/IQuotationRepository";
import { WalletResponseDto } from "../../../../wallet/application/dtos/response/wallet-response.dto";
import type { CreditWalletInputDto } from "../../../../wallet/application/dtos/request/credit-wallet.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class UpdateBookingStatusUseCase implements IUseCase<UpdateBookingStatusInputDto, BookingResponseDto> {
    constructor(
        private readonly _bookingRepository: IBookingRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _quotationRepository: IQuotationRepository,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>,
        private readonly _creditWalletUseCase?: IUseCase<CreditWalletInputDto, WalletResponseDto>
    ) {}

    async execute(input: UpdateBookingStatusInputDto): Promise<BookingResponseDto> {
        const details = await this._bookingRepository.findDetailsById(input.bookingId);
        if (!details) {
            throw new ApplicationError(ERROR_CODES.BOOKING_NOT_FOUND, ERROR_MESSAGES.BOOKING.BOOKING_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const providerProfile = await this._providerRepository.findProfileByUserId(input.userId);

        const isProviderAction = Boolean(
            (providerProfile && providerProfile.id === details.booking.provider_id) ||
            details.booking.provider_id === input.userId ||
            (providerProfile && providerProfile.user_id === details.booking.provider_id) ||
            details.providerUserId === input.userId
        );
        const isCustomerAction = details.booking.customer_id === input.userId;

        const isAuthorized = isCustomerAction || isProviderAction;

        if (!isAuthorized) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.BOOKING.YOU_ARE_NOT_AUTHORIZED_TO_UPDATE_THIS_BOOKING, ERROR_KINDS.AUTHENTICATION);
        }

        const currentBookingStatus = details.booking.status;
        if (currentBookingStatus === APPLICATION_CONSTANTS.BOOKING.COMPLETED_2 || currentBookingStatus === APPLICATION_CONSTANTS.BOOKING.CANCELLED_2 || currentBookingStatus === APPLICATION_CONSTANTS.BOOKING.CLOSED) {
            throw new ApplicationError(ERROR_CODES.TERMINAL_STATE, `This booking is ${currentBookingStatus.toLowerCase()} and cannot be modified.`, ERROR_KINDS.VALIDATION);
        }

        if (isCustomerAction && input.status !== APPLICATION_CONSTANTS.BOOKING.CANCELLED_2) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.BOOKING.CUSTOMERS_CAN_ONLY_CANCEL_BOOKINGS, ERROR_KINDS.AUTHENTICATION);
        }

        if (input.status === APPLICATION_CONSTANTS.BOOKING.CANCELLED_2) {
            if (isProviderAction) {
                if (details.booking.status !== APPLICATION_CONSTANTS.BOOKING.CONFIRMED_2) {
                    throw new ApplicationError(ERROR_CODES.CANNOT_CANCEL, ERROR_MESSAGES.BOOKING.PROVIDER_CAN_ONLY_CANCEL_BEFORE_DISPATCHING_OR_T, ERROR_KINDS.VALIDATION);
                }
                const priorCancellations = await this._bookingRepository.countProviderCancellations(details.booking.provider_id);
                if (priorCancellations >= 2) {
                    throw new ApplicationError(ERROR_CODES.PROVIDER_CANCELLATION_LIMIT_EXCEEDED, ERROR_MESSAGES.BOOKING.YOU_HAVE_ALREADY_REACHED_THE_MAXIMUM_LIMIT_OF_2_, ERROR_KINDS.VALIDATION);
                }
            } else if (isCustomerAction) {
                if (details.booking.status !== APPLICATION_CONSTANTS.BOOKING.CONFIRMED_2 && details.booking.status !== APPLICATION_CONSTANTS.BOOKING.EN_ROUTE) {
                    throw new ApplicationError(ERROR_CODES.CANNOT_CANCEL, ERROR_MESSAGES.BOOKING.BOOKING_CANNOT_BE_CANCELLED_ONCE_WORK_OR_INSPECT, ERROR_KINDS.VALIDATION);
                }
            }
            if (!input.notes || !input.notes.trim()) {
                throw new ApplicationError(ERROR_CODES.CANCELLATION_REASON_REQUIRED, ERROR_MESSAGES.BOOKING.PLEASE_PROVIDE_A_REASON_FOR_CANCELLING_THIS_BOOK, ERROR_KINDS.VALIDATION);
            }
        }

        let history: BookingStatusHistoryItem[] = [];
        if (details.booking.notes) {
            try {
                const parsed = JSON.parse(details.booking.notes);
                if (Array.isArray(parsed)) {
                    history = parsed;
                } else if (typeof parsed === "object" && parsed !== null) {
                    history = [parsed];
                } else if (typeof details.booking.notes === "string" && details.booking.notes.trim()) {
                    history = [{
                        status: details.booking.status,
                        note: details.booking.notes,
                        timestamp: details.booking.updated_at.toISOString(),
                        authorName: providerProfile?.business_name || null
                    }];
                }
            } catch {
                if (details.booking.notes.trim()) {
                    history = [{
                        status: details.booking.status,
                        note: details.booking.notes,
                        timestamp: details.booking.updated_at.toISOString(),
                        authorName: providerProfile?.business_name || null
                    }];
                }
            }
        }

        if (input.notes && input.notes.trim()) {
            history.push({
                status: input.status,
                note: input.notes.trim(),
                timestamp: new Date().toISOString(),
                authorName: isProviderAction ? (providerProfile?.business_name || APPLICATION_CONSTANTS.BOOKING.PROVIDER) : APPLICATION_CONSTANTS.BOOKING.CUSTOMER
            });
        }

        const serializedNotes = history.length > 0 ? JSON.stringify(history) : details.booking.notes;

        const nextPaymentStatus = input.paymentStatus || (
            input.status === APPLICATION_CONSTANTS.BOOKING.COMPLETED_2
                ? APPLICATION_CONSTANTS.BOOKING.PAID
                : input.status === APPLICATION_CONSTANTS.BOOKING.CANCELLED_2
                    ? APPLICATION_CONSTANTS.BOOKING.REFUNDED
                    : details.booking.payment_status
        );

        const isFixedQuote = details.quotationType === APPLICATION_CONSTANTS.BOOKING.FIXED;
        let resolvedTotalAmount: number | undefined = undefined;
        if (input.totalAmount !== undefined && Number(input.totalAmount) > 0) {
            if (!isFixedQuote) {
                resolvedTotalAmount = Math.max(Number(input.totalAmount), Number(details.booking.advance_amount || 0));
            }
        }

        const updated = await this._bookingRepository.update(details.booking.id, {
            status: input.status,
            notes: serializedNotes,
            paymentStatus: nextPaymentStatus,
            totalAmount: resolvedTotalAmount
        });

        if (!updated) {
            throw new ApplicationError(ERROR_CODES.UPDATE_FAILED, ERROR_MESSAGES.BOOKING.FAILED_TO_UPDATE_BOOKING_STATUS, ERROR_KINDS.INTERNAL);
        }

        if (input.status === APPLICATION_CONSTANTS.BOOKING.CANCELLED_2) {
            const cancelActorName = isProviderAction ? (providerProfile?.business_name || APPLICATION_CONSTANTS.BOOKING.PROVIDER) : APPLICATION_CONSTANTS.BOOKING.CUSTOMER;
            await this._serviceRequestRepository.updateStatus(details.booking.service_request_id, APPLICATION_CONSTANTS.BOOKING.EXPIRED).catch(() => null);
            await this._quotationRepository.update(details.booking.quotation_id, {
                status: APPLICATION_CONSTANTS.BOOKING.WITHDRAWN,
                rejectionReason: `Booking cancelled by ${cancelActorName}: ${input.notes || APPLICATION_CONSTANTS.BOOKING.NO_CANCELLATION_REASON_PROVIDED}`
            }).catch(() => null);
            const advancePaid = details.booking.advance_amount && details.booking.advance_amount > 0
                ? details.booking.advance_amount
                : details.booking.total_amount;

            if (this._creditWalletUseCase && advancePaid > 0) {
                if (isProviderAction) {
                    await this._creditWalletUseCase.execute({
                        userId: details.booking.customer_id,
                        amount: advancePaid,
                        category: APPLICATION_CONSTANTS.BOOKING.REFUND,
                        bookingId: details.booking.id,
                        description: `Refund for cancelled booking #${details.booking.booking_number}`,
                        referenceId: details.booking.booking_number
                    }).catch(() => null);
                } else {
                    const priorCustomerCancellations = await this._bookingRepository.countCustomerCancellations(details.booking.customer_id);
                    const policy = calculateCancellationPolicy({
                        role: USER_ROLES.CUSTOMER,
                        status: details.booking.status,
                        quotationType: details.quotationType,
                        advancePaid,
                        cancellationsUsed: priorCustomerCancellations,
                        maxAllowedCancellations: 2
                    });

                    if (policy.refundableAmount > 0) {
                        await this._creditWalletUseCase.execute({
                            userId: details.booking.customer_id,
                            amount: policy.refundableAmount,
                            category: APPLICATION_CONSTANTS.BOOKING.REFUND,
                            bookingId: details.booking.id,
                            description: `Refund for cancelled booking #${details.booking.booking_number}`,
                            referenceId: details.booking.booking_number
                        }).catch(() => null);
                    }

                    if (policy.cancellationFee > 0) {
                        const providerProfileRecord = await this._providerRepository.findById(details.booking.provider_id);
                        if (providerProfileRecord && providerProfileRecord.user_id) {
                            await this._creditWalletUseCase.execute({
                                userId: providerProfileRecord.user_id,
                                amount: policy.cancellationFee,
                                category: APPLICATION_CONSTANTS.BOOKING.EARNINGS,
                                bookingId: details.booking.id,
                                description: `Cancellation compensation fee for booking #${details.booking.booking_number}`,
                                referenceId: details.booking.booking_number
                            }).catch(() => null);
                        }
                    }
                }
            }
        }

        if (input.status === APPLICATION_CONSTANTS.BOOKING.COMPLETED_2) {
            await this._serviceRequestRepository.updateStatus(details.booking.service_request_id, APPLICATION_CONSTANTS.BOOKING.COMPLETED_2).catch(() => null);
            await this._providerRepository.incrementCompletedJobs(details.booking.provider_id).catch(() => null);

            if (this._creditWalletUseCase && details.booking.payment_status !== APPLICATION_CONSTANTS.BOOKING.PAID) {
                const profile = await this._providerRepository.findById(details.booking.provider_id);
                if (profile && profile.user_id) {
                    const finalTotal = resolvedTotalAmount || details.booking.total_amount;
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
                            category: APPLICATION_CONSTANTS.BOOKING.EARNINGS,
                            bookingId: details.booking.id,
                            description: `Earnings for completed booking #${details.booking.booking_number} (net of 5% platform commission)`,
                            referenceId: details.booking.booking_number
                        }).catch(() => null);
                    }
                }
            }
        }

        const updatedDetails = await this._bookingRepository.findDetailsById(updated.id);

        if (this._createNotificationUseCase) {
            let targetRecipientId: string | null = null;

            if (isCustomerAction) {
                const profile = await this._providerRepository.findById(details.booking.provider_id);
                targetRecipientId = profile ? profile.user_id : null;
            } else {
                targetRecipientId = details.booking.customer_id;
            }

            if (targetRecipientId) {
                let message: string;
                let title = `Booking ${BookingStatusToTitle[input.status] || input.status}`;
                let type: string = APPLICATION_CONSTANTS.BOOKING.BOOKING_STATUS_UPDATED;

                if (input.status === APPLICATION_CONSTANTS.BOOKING.CANCELLED_2) {
                    type = APPLICATION_CONSTANTS.BOOKING.BOOKING_CANCELLED;
                    if (isProviderAction) {
                        title = APPLICATION_CONSTANTS.BOOKING.BOOKING_CANCELLED_BY_PROVIDER;
                        message = `Booking #${details.booking.booking_number} for "${details.serviceRequestTitle || APPLICATION_CONSTANTS.BOOKING.SERVICE}" was cancelled by the provider. Reason: ${input.notes || APPLICATION_CONSTANTS.BOOKING.EMERGENCY_SCHEDULE_CONFLICT}. A full refund has been initiated to your account.`;
                    } else {
                        title = APPLICATION_CONSTANTS.BOOKING.BOOKING_CANCELLED_BY_CUSTOMER;
                        message = `Booking #${details.booking.booking_number} for "${details.serviceRequestTitle || APPLICATION_CONSTANTS.BOOKING.SERVICE}" was cancelled by the customer before dispatch. Reason: ${input.notes || APPLICATION_CONSTANTS.BOOKING.CUSTOMER_REQUESTED_CANCELLATION}.`;
                    }
                } else if (input.status === APPLICATION_CONSTANTS.BOOKING.PAYMENT_PENDING_2) {
                    message = `Booking #${details.booking.booking_number} total confirmed at ₹${(resolvedTotalAmount || details.booking.total_amount).toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)}. Please review and settle the remaining balance.`;
                } else {
                    message = `Booking #${details.booking.booking_number} for "${details.serviceRequestTitle || APPLICATION_CONSTANTS.BOOKING.SERVICE}" has been marked as ${input.status}.`;
                }

                await this._createNotificationUseCase.execute({
                    recipientId: targetRecipientId,
                    type,
                    title,
                    title_code: type,
                    message
                }).catch(() => null);
            }
        }

        return BookingMapper.toResponseDto(updatedDetails || updated);
    }
}
