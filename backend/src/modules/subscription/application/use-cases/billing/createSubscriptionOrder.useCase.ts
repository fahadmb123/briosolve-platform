import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ISubscriptionPlanRepository } from "../../../domain/repositories/ISubscriptionPlanRepository";
import { IRazorpayService } from "../../../../payment/domain/services/IRazorpayService";
import { CreateSubscriptionOrderUseCaseDto } from "../../dtos/request/create-subscription-order.dto";
import { SubscriptionOrderResponseDto } from "../../dtos/response/subscription-order-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class CreateSubscriptionOrderUseCase implements IUseCase<CreateSubscriptionOrderUseCaseDto, SubscriptionOrderResponseDto> {
    constructor(
        private readonly _planRepository: ISubscriptionPlanRepository,
        private readonly _razorpayService: IRazorpayService
    ) {}

    async execute(input: CreateSubscriptionOrderUseCaseDto): Promise<SubscriptionOrderResponseDto> {
        const plan = await this._planRepository.findById(input.planId);
        if (!plan) {
            throw new ApplicationError(ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.SUBSCRIPTION.SUBSCRIPTION_PLAN_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        if (!plan.is_active) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.SUBSCRIPTION.THIS_PLAN_IS_CURRENTLY_NOT_AVAILABLE_FOR_PURCHAS, ERROR_KINDS.VALIDATION);
        }

        if (plan.price <= 0) {
            throw new ApplicationError(ERROR_CODES.BAD_REQUEST, ERROR_MESSAGES.SUBSCRIPTION.FREE_TIER_PLANS_DO_NOT_REQUIRE_PAYMENT_ORDERS, ERROR_KINDS.VALIDATION);
        }

        const amountInPaise = Math.round(plan.price * 100);
        const receipt = `sub_${Date.now().toString().slice(-8)}_${input.userId.slice(0, 6)}`;

        const order = await this._razorpayService.createOrder({
            amountInPaise,
            currency: plan.currency || APPLICATION_CONSTANTS.SUBSCRIPTION.INR,
            receipt,
            notes: {
                userId: input.userId,
                planId: plan.id,
                tier: plan.tier,
                targetRole: input.userRole
            }
        });

        return {
            orderId: order.id,
            amount: plan.price,
            currency: order.currency || plan.currency || APPLICATION_CONSTANTS.SUBSCRIPTION.INR,
            keyId: this._razorpayService.getKeyId(),
            planId: plan.id,
            planName: plan.name
        };
    }
}
