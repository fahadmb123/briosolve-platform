import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IUserSubscriptionRepository } from "../../../domain/repositories/IUserSubscriptionRepository";
import { GetSubscribersDto } from "../../dtos/request/get-subscribers.dto";
import { SubscriberResponseDto } from "../../dtos/response/subscriber-response.dto";

export class GetSubscribersUseCase implements IUseCase<GetSubscribersDto, SubscriberResponseDto[]> {
    constructor(private readonly _subscriptionRepository: IUserSubscriptionRepository) {}

    async execute(input: GetSubscribersDto = {}): Promise<SubscriberResponseDto[]> {
        return this._subscriptionRepository.findAllSubscribers(input);
    }
}
