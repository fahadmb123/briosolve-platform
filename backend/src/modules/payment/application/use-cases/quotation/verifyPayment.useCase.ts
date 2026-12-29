import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IQuotationRepository } from "../../../../quotation-submission/domain/repositories/IQuotationRepository";
import { IServiceRequestRepository } from "../../../../service-request/domain/repositories/IServiceRequestRepository";
import { IBookingRepository } from "../../../../booking/domain/repositories/IBookingRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { IRazorpayService } from "../../../domain/services/IRazorpayService";
import { VerifyPaymentInputDto } from "../../dtos/request/verify-payment.dto";
import { VerifyPaymentResponseDto } from "../../dtos/response/verify-payment-response.dto";
import { PaymentMapper } from "../../mappers/payment.mapper";
import { BookingMapper } from "../../../../booking/application/mappers/booking.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class VerifyPaymentUseCase implements IUseCase<VerifyPaymentInputDto, VerifyPaymentResponseDto> {
    constructor(
        private readonly _quotationRepository: IQuotationRepository,
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _bookingRepository: IBookingRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _razorpayService: IRazorpayService,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: VerifyPaymentInputDto): Promise<VerifyPaymentResponseDto> {
        const isValid = this._razorpayService.verifySignature(
            input.razorpayOrderId,
            input.razorpayPaymentId,
            input.razorpaySignature
        );

        if (!isValid) {
            throw new ApplicationError(ERROR_CODES.INVALID_SIGNATURE, ERROR_MESSAGES.PAYMENT.PAYMENT_VERIFICATION_FAILED_INVALID_SIGNATURE, ERROR_KINDS.VALIDATION);
        }

        const quotation = await this._quotationRepository.findById(input.quotationId);
        if (!quotation) {
            throw new ApplicationError(ERROR_CODES.QUOTATION_NOT_FOUND, ERROR_MESSAGES.PAYMENT.QUOTATION_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const serviceRequest = await this._serviceRequestRepository.findById(quotation.service_request_id);
        if (!serviceRequest) {
            throw new ApplicationError(ERROR_CODES.REQUEST_NOT_FOUND, ERROR_MESSAGES.PAYMENT.SERVICE_REQUEST_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (serviceRequest.customer_id !== input.customerId) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.PAYMENT.YOU_ARE_NOT_AUTHORIZED_FOR_THIS_PAYMENT, ERROR_KINDS.AUTHENTICATION);
        }

        await this._quotationRepository.update(quotation.id, {
            status: APPLICATION_CONSTANTS.PAYMENT.ACCEPTED
        });

        const allQuotes = await this._quotationRepository.findByServiceRequestId(quotation.service_request_id);
        const otherQuotes = allQuotes.filter((q) => q.id !== quotation.id && q.status === APPLICATION_CONSTANTS.PAYMENT.PENDING);

        for (const other of otherQuotes) {
            await this._quotationRepository.update(other.id, {
                status: APPLICATION_CONSTANTS.PAYMENT.REJECTED
            });
        }

        await this._serviceRequestRepository.updateStatus(serviceRequest.id, APPLICATION_CONSTANTS.PAYMENT.ACCEPTED);

        let booking = await this._bookingRepository.findByQuotationId(quotation.id);
        if (!booking) {
            const createBookingDto = BookingMapper.toCreateRepoDto({
                serviceRequestId: serviceRequest.id,
                quotationId: quotation.id,
                customerId: input.customerId,
                providerId: quotation.provider_id,
                amount: quotation.amount,
                scheduledDate: quotation.valid_until_date || serviceRequest.specific_date,
                scheduledTime: quotation.available_date_time,
                paymentId: input.razorpayPaymentId,
                orderId: input.razorpayOrderId,
                notes: quotation.work_description
            });
            booking = await this._bookingRepository.create(createBookingDto);
        }

        if (this._createNotificationUseCase) {
            const providerProfile = await this._providerRepository.findById(quotation.provider_id);

            if (providerProfile) {
                await this._createNotificationUseCase.execute({
                    recipientId: providerProfile.user_id,
                    type: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CREATED,
                    title: APPLICATION_CONSTANTS.PAYMENT.NEW_BOOKING_CONFIRMED,
                    title_code: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CREATED,
                    message: `Customer payment is secured in escrow. Booking #${booking?.booking_number || APPLICATION_CONSTANTS.PAYMENT.EMPTY} confirmed for "${serviceRequest.title}".`
                }).catch(() => null);
            }

            await this._createNotificationUseCase.execute({
                recipientId: input.customerId,
                type: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CONFIRMED,
                title: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CONFIRMED_2,
                title_code: APPLICATION_CONSTANTS.PAYMENT.BOOKING_CONFIRMED,
                message: `Payment successful! Your booking #${booking?.booking_number || APPLICATION_CONSTANTS.PAYMENT.EMPTY} for "${serviceRequest.title}" is confirmed with 15-day service warranty.`
            }).catch(() => null);

            for (const other of otherQuotes) {
                const otherProfile = await this._providerRepository.findById(other.provider_id);

                if (otherProfile) {
                    await this._createNotificationUseCase.execute({
                        recipientId: otherProfile.user_id,
                        type: APPLICATION_CONSTANTS.PAYMENT.QUOTATION_REJECTED,
                        title: APPLICATION_CONSTANTS.PAYMENT.QUOTATION_UPDATE,
                        title_code: APPLICATION_CONSTANTS.PAYMENT.QUOTATION_REJECTED,
                        message: `Another quotation was accepted for "${serviceRequest.title}". Thank you for your submission.`
                    }).catch(() => null);
                }
            }
        }

        return PaymentMapper.toVerifyPaymentResponseDto(
            quotation.id,
            serviceRequest.id,
            input.razorpayPaymentId,
            APPLICATION_CONSTANTS.PAYMENT.ACCEPTED,
            booking?.id,
            booking?.booking_number
        );
    }
}
