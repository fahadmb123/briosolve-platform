import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ISubscriptionPaymentRepository } from "../../../domain/repositories/ISubscriptionPaymentRepository";
import { SubscriptionTransactionResponseDto } from "../../dtos/response/subscription-transaction-response.dto";

export class GetUserInvoicesUseCase implements IUseCase<{ userId: string }, SubscriptionTransactionResponseDto[]> {
    constructor(private readonly _paymentRepository: ISubscriptionPaymentRepository) {}

    async execute(input: { userId: string }): Promise<SubscriptionTransactionResponseDto[]> {
        return this._paymentRepository.findUserInvoices(input.userId);
    }
}
