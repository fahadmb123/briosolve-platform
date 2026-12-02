import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ISubscriptionPlanRepository } from "../../../domain/repositories/ISubscriptionPlanRepository";
import { IRazorpayService } from "../../../../payment/domain/services/IRazorpayService";
import { CreateSubscriptionOrderUseCaseDto } from "../../dtos/request/create-subscription-order.dto";
import { SubscriptionOrderResponseDto } from "../../dtos/response/subscription-order-response.dto";

export class CreateSubscriptionOrderUseCase implements IUseCase<CreateSubscriptionOrderUseCaseDto, SubscriptionOrderResponseDto> {
    constructor(
        private readonly _planRepository: ISubscriptionPlanRepository,
        private readonly _razorpayService: IRazorpayService
    ) {}

    async execute(input: CreateSubscriptionOrderUseCaseDto): Promise<SubscriptionOrderResponseDto> {
        const plan = await this._planRepository.findById(input.planId);
        if (!plan) {
            throw new ApplicationError("NOT_FOUND", "Subscription plan not found", "NOT_FOUND");
        }

        if (!plan.is_active) {
            throw new ApplicationError("BAD_REQUEST", "This plan is currently not available for purchase", "VALIDATION");
        }

        if (plan.price <= 0) {
            throw new ApplicationError("BAD_REQUEST", "Free tier plans do not require payment orders", "VALIDATION");
        }

        const amountInPaise = Math.round(plan.price * 100);
        const receipt = `sub_${Date.now().toString().slice(-8)}_${input.userId.slice(0, 6)}`;

        const order = await this._razorpayService.createOrder({
            amountInPaise,
            currency: plan.currency || "INR",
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
            currency: order.currency || plan.currency || "INR",
            keyId: this._razorpayService.getKeyId(),
            planId: plan.id,
            planName: plan.name
        };
    }
}
