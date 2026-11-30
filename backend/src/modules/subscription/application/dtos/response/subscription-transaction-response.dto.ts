import { PlanTargetRole } from "../../../domain/entities/subscription-plan.entity";

export type SubscriptionPaymentStatus = "COMPLETED" | "PENDING" | "FAILED" | "REFUNDED";

export type SubscriptionTransactionResponseDto = {
    id: string;
    gatewayPaymentId: string;
    gatewayOrderId: string;
    userId: string;
    userName: string;
    userEmail: string;
    planName: string;
    role: PlanTargetRole;
    amount: number;
    currency: string;
    paymentMethod: string;
    status: SubscriptionPaymentStatus;
    createdAt: string;
    invoiceUrl?: string;
};
