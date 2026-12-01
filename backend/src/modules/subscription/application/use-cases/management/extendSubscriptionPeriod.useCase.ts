import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserSubscriptionRepository } from "../../../domain/repositories/IUserSubscriptionRepository";
import { ExtendSubscriptionDto } from "../../dtos/request/extend-subscription.dto";
import { SubscriberResponseDto } from "../../dtos/response/subscriber-response.dto";

export class ExtendSubscriptionPeriodUseCase implements IUseCase<ExtendSubscriptionDto, SubscriberResponseDto | null> {
    constructor(private readonly _subscriptionRepository: IUserSubscriptionRepository) {}

    async execute(input: ExtendSubscriptionDto): Promise<SubscriberResponseDto | null> {
        return this._subscriptionRepository.extendPeriod(input.subscriptionId, input.days);
    }
}
