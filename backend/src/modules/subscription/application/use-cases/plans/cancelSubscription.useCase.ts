import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserSubscriptionRepository } from "../../../domain/repositories/IUserSubscriptionRepository";
import { SubscriberResponseDto } from "../../dtos/response/subscriber-response.dto";

export class CancelSubscriptionUseCase implements IUseCase<{ subscriptionId: string }, SubscriberResponseDto | null> {
    constructor(private readonly _subscriptionRepository: IUserSubscriptionRepository) {}

    async execute(input: { subscriptionId: string }): Promise<SubscriberResponseDto | null> {
        return this._subscriptionRepository.cancelSubscriber(input.subscriptionId);
    }
}
