import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ISubscriptionPlanRepository } from "../../../domain/repositories/ISubscriptionPlanRepository";
import { GetSubscriptionPlansDto } from "../../dtos/request/get-subscription-plans.dto";
import { SubscriptionPlanResponseDto } from "../../dtos/response/subscription-plan-response.dto";
import { SubscriptionMapper } from "../../mappers/subscription.mapper";

export class GetSubscriptionPlansUseCase implements IUseCase<GetSubscriptionPlansDto, SubscriptionPlanResponseDto[]> {
    constructor(private readonly _planRepository: ISubscriptionPlanRepository) {}

    async execute(input: GetSubscriptionPlansDto = {}): Promise<SubscriptionPlanResponseDto[]> {
        const plans = input.activeOnly
            ? await this._planRepository.findAllActive(input.targetRole)
            : await this._planRepository.findAll(input.targetRole);

        return plans.map((plan) => SubscriptionMapper.toPlanResponseDto(plan));
    }
}
