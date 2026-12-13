import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreatePaymentOrderInputDto } from "../../application/dtos/request/create-payment-order.dto";
import { CreatePaymentOrderResponseDto } from "../../application/dtos/response/create-payment-order-response.dto";
import { VerifyPaymentInputDto } from "../../application/dtos/request/verify-payment.dto";
import { VerifyPaymentResponseDto } from "../../application/dtos/response/verify-payment-response.dto";
import { CreateBookingPaymentOrderInputDto } from "../../application/dtos/request/create-booking-payment-order.dto";
import { CreateBookingPaymentOrderResponseDto } from "../../application/dtos/response/create-booking-payment-order-response.dto";
import { VerifyBookingPaymentInputDto } from "../../application/dtos/request/verify-booking-payment.dto";
import { VerifyBookingPaymentResponseDto } from "../../application/dtos/response/verify-booking-payment-response.dto";

export class PaymentController extends BaseController {
    constructor(
        private readonly _createPaymentOrderUseCase: IUseCase<CreatePaymentOrderInputDto, CreatePaymentOrderResponseDto>,
        private readonly _verifyPaymentUseCase: IUseCase<VerifyPaymentInputDto, VerifyPaymentResponseDto>,
        private readonly _createBookingPaymentOrderUseCase?: IUseCase<CreateBookingPaymentOrderInputDto, CreateBookingPaymentOrderResponseDto>,
        private readonly _verifyBookingPaymentUseCase?: IUseCase<VerifyBookingPaymentInputDto, VerifyBookingPaymentResponseDto>
    ) {
        super();
    }

    createOrder = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        const quotationId = req.body?.quotationId;

        const response = await this._createPaymentOrderUseCase.execute({
            quotationId,
            customerId: customerId!
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.PAYMENT.PAYMENT_ORDER_CREATED, response, 201);
    };

    verifyAndAccept = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        const { quotationId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

        const response = await this._verifyPaymentUseCase.execute({
            quotationId,
            customerId: customerId!,
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.PAYMENT.PAYMENT_VERIFIED_AND_QUOTATION_ACCEPTED, response, 200);
    };

    createBookingOrder = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        const bookingId = req.body?.bookingId;

        if (!this._createBookingPaymentOrderUseCase) {
            return this.sendError(res, ERROR_MESSAGES.PAYMENT.SERVICE_UNAVAILABLE, 500);
        }

        const response = await this._createBookingPaymentOrderUseCase.execute({
            bookingId,
            customerId: customerId!
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.PAYMENT.BOOKING_PAYMENT_ORDER_CREATED, response, 201);
    };

    verifyBookingPayment = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

        if (!this._verifyBookingPaymentUseCase) {
            return this.sendError(res, ERROR_MESSAGES.PAYMENT.SERVICE_UNAVAILABLE, 500);
        }

        const response = await this._verifyBookingPaymentUseCase.execute({
            bookingId,
            customerId: customerId!,
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.PAYMENT.BOOKING_PAYMENT_VERIFIED_AND_COMPLETED, response, 200);
    };
}
