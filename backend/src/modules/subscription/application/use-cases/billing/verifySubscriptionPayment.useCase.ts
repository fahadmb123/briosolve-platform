import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserSubscriptionRepository } from "../../../domain/repositories/IUserSubscriptionRepository";
import { ISubscriptionPlanRepository } from "../../../domain/repositories/ISubscriptionPlanRepository";
import { ISubscriptionPaymentRepository } from "../../../domain/repositories/ISubscriptionPaymentRepository";
import { IRazorpayService } from "../../../../payment/domain/services/IRazorpayService";
import { VerifySubscriptionPaymentUseCaseDto } from "../../dtos/request/verify-subscription-payment.dto";
import { MySubscriptionResponseDto } from "../../dtos/response/my-subscription-response.dto";
import { SubscriptionMapper } from "../../mappers/subscription.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class VerifySubscriptionPaymentUseCase implements IUseCase<VerifySubscriptionPaymentUseCaseDto, MySubscriptionResponseDto> {
    constructor(
        private readonly _userSubscriptionRepository: IUserSubscriptionRepository,
        private readonly _planRepository: ISubscriptionPlanRepository,
        private readonly _subscriptionPaymentRepository: ISubscriptionPaymentRepository,
        private readonly _razorpayService: IRazorpayService
    ) {}

    async execute(input: VerifySubscriptionPaymentUseCaseDto): Promise<MySubscriptionResponseDto> {
        const isValid = this._razorpayService.verifySignature(
            input.razorpayOrderId,
            input.razorpayPaymentId,
            input.razorpaySignature
        );

        if (!isValid) {
            throw new ApplicationError(ERROR_CODES.INVALID_SIGNATURE, ERROR_MESSAGES.SUBSCRIPTION.PAYMENT_VERIFICATION_FAILED_INVALID_SIGNATURE, ERROR_KINDS.VALIDATION);
        }

        const plan = await this._planRepository.findById(input.planId);
        if (!plan) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SUBSCRIPTION.SUBSCRIPTION_PLAN_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const now = new Date();
        const durationDays = plan.billing_period === APPLICATION_CONSTANTS.SUBSCRIPTION.YEARLY ? 365 : 30;
        const periodEnd = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

        const existingSub = await this._userSubscriptionRepository.findByUserId(input.userId);

        let subscription;
        if (existingSub) {
            subscription = await this._userSubscriptionRepository.update(existingSub.id, {
                planId: plan.id,
                status: APPLICATION_CONSTANTS.SUBSCRIPTION.ACTIVE,
                currentPeriodStart: now,
                currentPeriodEnd: periodEnd,
                cancelAtPeriodEnd: false,
                canceledAt: null,
                gatewaySubscriptionId: input.razorpayPaymentId
            });
        } else {
            subscription = await this._userSubscriptionRepository.create({
                userId: input.userId,
                planId: plan.id,
                status: APPLICATION_CONSTANTS.SUBSCRIPTION.ACTIVE,
                currentPeriodStart: now,
                currentPeriodEnd: periodEnd,
                cancelAtPeriodEnd: false,
                gatewaySubscriptionId: input.razorpayPaymentId
            });
        }

        if (subscription) {
            await this._subscriptionPaymentRepository.createPayment({
                subscriptionId: subscription.id,
                userId: input.userId,
                amount: plan.price,
                currency: plan.currency || APPLICATION_CONSTANTS.SUBSCRIPTION.INR,
                status: APPLICATION_CONSTANTS.SUBSCRIPTION.COMPLETED,
                gatewayPaymentId: input.razorpayPaymentId,
                gatewayOrderId: input.razorpayOrderId,
                gatewaySignature: input.razorpaySignature,
                paymentMethod: APPLICATION_CONSTANTS.SUBSCRIPTION.RAZORPAY_ONLINE
            });
        }

        return SubscriptionMapper.toMySubscriptionDto(plan, subscription);
    }
}
