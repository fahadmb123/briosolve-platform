import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IQuotationRepository } from "../../../../quotation-submission/domain/repositories/IQuotationRepository";
import { IServiceRequestRepository } from "../../../../service-request/domain/repositories/IServiceRequestRepository";
import { IUserRepository } from "../../../../user-management/domain/repositories/IUserRepository";
import { IRazorpayService } from "../../../domain/services/IRazorpayService";
import { CreatePaymentOrderInputDto } from "../../dtos/request/create-payment-order.dto";
import { CreatePaymentOrderResponseDto } from "../../dtos/response/create-payment-order-response.dto";
import { PaymentMapper } from "../../mappers/payment.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class CreatePaymentOrderUseCase implements IUseCase<CreatePaymentOrderInputDto, CreatePaymentOrderResponseDto> {
    constructor(
        private readonly _quotationRepository: IQuotationRepository,
        private readonly _serviceRequestRepository: IServiceRequestRepository,
        private readonly _userRepository: IUserRepository,
        private readonly _razorpayService: IRazorpayService
    ) {}

    async execute(input: CreatePaymentOrderInputDto): Promise<CreatePaymentOrderResponseDto> {
        const quotation = await this._quotationRepository.findById(input.quotationId);
        if (!quotation) {
            throw new ApplicationError(ERROR_CODES.QUOTATION_NOT_FOUND, ERROR_MESSAGES.PAYMENT.QUOTATION_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (quotation.status !== APPLICATION_CONSTANTS.PAYMENT.PENDING) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, `Quotation is currently ${quotation.status.toLowerCase()}`, ERROR_KINDS.VALIDATION);
        }

        if (quotation.valid_until_date && new Date().getTime() > new Date(quotation.valid_until_date).getTime()) {
            await this._quotationRepository.update(quotation.id, {
                status: APPLICATION_CONSTANTS.PAYMENT.EXPIRED,
                rejectionReason: APPLICATION_CONSTANTS.PAYMENT.QUOTATION_VALIDITY_EXPIRED
            });
            throw new ApplicationError(ERROR_CODES.QUOTATION_EXPIRED, ERROR_MESSAGES.PAYMENT.THIS_QUOTATION_HAS_EXPIRED_AND_CAN_NO_LONGER_BE_, ERROR_KINDS.VALIDATION);
        }

        const serviceRequest = await this._serviceRequestRepository.findById(quotation.service_request_id);
        if (!serviceRequest) {
            throw new ApplicationError(ERROR_CODES.REQUEST_NOT_FOUND, ERROR_MESSAGES.PAYMENT.SERVICE_REQUEST_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (serviceRequest.customer_id !== input.customerId) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.PAYMENT.YOU_ARE_NOT_AUTHORIZED_TO_MAKE_PAYMENT_FOR_THIS__2, ERROR_KINDS.AUTHENTICATION);
        }

        if (serviceRequest.status === APPLICATION_CONSTANTS.PAYMENT.CANCELLED || serviceRequest.status === APPLICATION_CONSTANTS.PAYMENT.EXPIRED || serviceRequest.status === APPLICATION_CONSTANTS.PAYMENT.COMPLETED) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, `Cannot pay for a ${serviceRequest.status.toLowerCase()} service request`, ERROR_KINDS.VALIDATION);
        }

        const baseAmount = Number(quotation.amount);
        const platformFee = Math.round(baseAmount * 0.05);
        const totalAmount = baseAmount + platformFee;
        const amountInPaise = Math.round(totalAmount * 100);

        const customerUser = await this._userRepository.findById(input.customerId);

        const order = await this._razorpayService.createOrder({
            amountInPaise,
            currency: APPLICATION_CONSTANTS.PAYMENT.INR,
            receipt: `rcpt_${quotation.id.slice(0, 8)}_${Date.now().toString().slice(-4)}`,
            notes: {
                quotationId: quotation.id,
                serviceRequestId: serviceRequest.id,
                customerId: input.customerId,
                baseAmount: String(baseAmount),
                platformFee: String(platformFee)
            }
        });

        const keyId = this._razorpayService.getKeyId();

        return PaymentMapper.toCreatePaymentOrderResponseDto(
            order,
            { totalAmount, baseAmount, platformFee },
            keyId,
            quotation.id,
            serviceRequest.id,
            customerUser
        );
    }
}
