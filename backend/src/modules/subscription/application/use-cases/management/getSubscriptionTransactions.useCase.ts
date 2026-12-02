import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ISubscriptionPaymentRepository } from "../../../domain/repositories/ISubscriptionPaymentRepository";
import { GetSubscriptionTransactionsDto } from "../../dtos/request/get-subscription-transactions.dto";
import { SubscriptionTransactionResponseDto } from "../../dtos/response/subscription-transaction-response.dto";

export class GetSubscriptionTransactionsUseCase implements IUseCase<GetSubscriptionTransactionsDto, SubscriptionTransactionResponseDto[]> {
    constructor(private readonly _paymentRepository: ISubscriptionPaymentRepository) {}

    async execute(input: GetSubscriptionTransactionsDto = {}): Promise<SubscriptionTransactionResponseDto[]> {
        return this._paymentRepository.findAllTransactions(input);
    }
}
