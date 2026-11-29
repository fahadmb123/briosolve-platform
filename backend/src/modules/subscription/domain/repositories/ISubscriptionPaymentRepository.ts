import { GetSubscriptionTransactionsDto } from "../../application/dtos/request/get-subscription-transactions.dto";
import { SubscriptionTransactionResponseDto } from "../../application/dtos/response/subscription-transaction-response.dto";

export interface ISubscriptionPaymentRepository {
    findAllTransactions(filter?: GetSubscriptionTransactionsDto): Promise<SubscriptionTransactionResponseDto[]>;
}
