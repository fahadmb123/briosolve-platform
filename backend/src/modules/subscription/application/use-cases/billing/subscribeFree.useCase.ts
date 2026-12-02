import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IUserSubscriptionRepository } from "../../../domain/repositories/IUserSubscriptionRepository";
import { ISubscriptionPlanRepository } from "../../../domain/repositories/ISubscriptionPlanRepository";
import { MySubscriptionResponseDto } from "../../dtos/response/my-subscription-response.dto";
import { SubscriptionMapper } from "../../mappers/subscription.mapper";
import { SubscribeFreeUseCaseDto } from "../../dtos/request/subscribe-free.dto";

export class SubscribeFreeUseCase implements IUseCase<SubscribeFreeUseCaseDto, MySubscriptionResponseDto> {
    constructor(
        private readonly _userSubscriptionRepository: IUserSubscriptionRepository,
        private readonly _planRepository: ISubscriptionPlanRepository
    ) {}

    async execute(input: SubscribeFreeUseCaseDto): Promise<MySubscriptionResponseDto> {
        const plan = await this._planRepository.findById(input.planId);
        if (!plan) {
            throw new ApplicationError("NOT_FOUND", "Subscription plan not found", "NOT_FOUND");
        }

        if (plan.price > 0 || plan.tier !== "FREE") {
            throw new ApplicationError("BAD_REQUEST", "Selected plan is not a free plan", "VALIDATION");
        }

        const now = new Date();
        const tenYearsLater = new Date(now.getTime() + 10 * 365 * 24 * 60 * 60 * 1000);

        const existingSub = await this._userSubscriptionRepository.findByUserId(input.userId);

        let subscription;
        if (existingSub) {
            subscription = await this._userSubscriptionRepository.update(existingSub.id, {
                planId: plan.id,
                status: "ACTIVE",
                currentPeriodStart: now,
                currentPeriodEnd: tenYearsLater,
                cancelAtPeriodEnd: false,
                canceledAt: null
            });
        } else {
            subscription = await this._userSubscriptionRepository.create({
                userId: input.userId,
                planId: plan.id,
                status: "ACTIVE",
                currentPeriodStart: now,
                currentPeriodEnd: tenYearsLater,
                cancelAtPeriodEnd: false
            });
        }

        return SubscriptionMapper.toMySubscriptionDto(plan, subscription);
    }
}
