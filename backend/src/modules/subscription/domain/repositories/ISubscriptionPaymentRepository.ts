import { GetSubscriptionTransactionsDto } from "../../application/dtos/request/get-subscription-transactions.dto";
import { SubscriptionTransactionResponseDto } from "../../application/dtos/response/subscription-transaction-response.dto";

export interface CreateSubscriptionPaymentData {
    subscriptionId: string;
    userId: string;
    amount: number;
    currency?: string;
    status: "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";
    gatewayPaymentId?: string | null;
    gatewayOrderId?: string | null;
    gatewaySignature?: string | null;
    invoiceUrl?: string | null;
    paymentMethod?: string | null;
    failureReason?: string | null;
}

export interface ISubscriptionPaymentRepository {
    findAllTransactions(filter?: GetSubscriptionTransactionsDto): Promise<SubscriptionTransactionResponseDto[]>;
    createPayment(data: CreateSubscriptionPaymentData): Promise<Record<string, unknown>>;
    findUserInvoices(userId: string): Promise<SubscriptionTransactionResponseDto[]>;
}
