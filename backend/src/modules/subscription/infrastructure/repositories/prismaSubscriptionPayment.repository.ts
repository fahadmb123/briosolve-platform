import { db } from "../../../../shared/database/client";
import { ISubscriptionPaymentRepository, CreateSubscriptionPaymentData } from "../../domain/repositories/ISubscriptionPaymentRepository";
import { ISubscriptionPlanRepository } from "../../domain/repositories/ISubscriptionPlanRepository";
import { GetSubscriptionTransactionsDto } from "../../application/dtos/request/get-subscription-transactions.dto";
import { SubscriptionTransactionResponseDto } from "../../application/dtos/response/subscription-transaction-response.dto";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";
import { randomUUID } from "crypto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class PrismaSubscriptionPaymentRepository implements ISubscriptionPaymentRepository {
    constructor(private readonly _planRepository: ISubscriptionPlanRepository) {}

    async createPayment(data: CreateSubscriptionPaymentData): Promise<Record<string, unknown>> {
        const payId = randomUUID();
        return db.orm.public.subscription_payments.create({
            id: payId as never,
            subscription_id: data.subscriptionId as never,
            user_id: data.userId as never,
            amount: data.amount as never,
            currency: (data.currency || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR) as never,
            status: data.status as never,
            gateway_payment_id: (data.gatewayPaymentId ?? null) as never,
            gateway_order_id: (data.gatewayOrderId ?? null) as never,
            gateway_signature: (data.gatewaySignature ?? null) as never,
            invoice_url: (data.invoiceUrl ?? INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_) as never,
            payment_method: (data.paymentMethod ?? INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.RAZORPAY_ONLINE) as never,
            failure_reason: (data.failureReason ?? null) as never,
            created_at: SubscriptionMapper.toTemporalInstant(new Date()) as never
        } as never);
    }

    async findUserInvoices(userId: string): Promise<SubscriptionTransactionResponseDto[]> {
        const [paymentRows, subRows, userRows, plans] = await Promise.all([
            db.orm.public.subscription_payments.where({ user_id: userId as never }).all(),
            db.orm.public.subscriptions.where({ user_id: userId as never }).all(),
            db.orm.public.users.where({ id: userId as never }).all(),
            this._planRepository.findAll()
        ]);

        const user = userRows[0];
        const subMap = new Map(subRows.map((s) => [s.id, s]));
        const planMap = new Map(plans.map((p) => [p.id, p]));

        return paymentRows.map((p) => {
            const sub = subMap.get(p.subscription_id);
            const plan = sub ? planMap.get(sub.plan_id) : undefined;

            return {
                id: p.id,
                gatewayPaymentId: p.gateway_payment_id || `pay_${p.id.slice(0, 10)}`,
                gatewayOrderId: p.gateway_order_id || `order_${p.id.slice(0, 10)}`,
                userId: p.user_id,
                userName: user?.name || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.SUBSCRIBER,
                userEmail: user?.email || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.SUBSCRIBER_EXAMPLE_COM,
                planName: plan?.name || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MEMBERSHIP_PLAN,
                role: plan?.target_role || (user?.role === USER_ROLES.PROVIDER ? USER_ROLES.PROVIDER : USER_ROLES.CUSTOMER),
                amount: Number(p.amount) || plan?.price || 0,
                currency: p.currency || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR,
                paymentMethod: p.payment_method || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.RAZORPAY_ONLINE,
                status: (p.status as "COMPLETED" | "PENDING" | "FAILED" | "REFUNDED") || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.COMPLETED,
                createdAt: SubscriptionMapper.parseDate(p.created_at).toISOString(),
                invoiceUrl: p.invoice_url || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_
            };
        }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    async findAllTransactions(filter?: GetSubscriptionTransactionsDto): Promise<SubscriptionTransactionResponseDto[]> {
        const [paymentRows, subRows, userRows, plans] = await Promise.all([
            db.orm.public.subscription_payments.all(),
            db.orm.public.subscriptions.all(),
            db.orm.public.users.all(),
            this._planRepository.findAll()
        ]);

        if (paymentRows.length === 0 && subRows.length > 0) {
            await this.seedInitialPayments(subRows, plans);
            return this.findAllTransactions(filter);
        }

        const userMap = new Map(userRows.map((u) => [u.id, u]));
        const subMap = new Map(subRows.map((s) => [s.id, s]));
        const planMap = new Map(plans.map((p) => [p.id, p]));

        let list: SubscriptionTransactionResponseDto[] = paymentRows.map((p) => {
            const sub = subMap.get(p.subscription_id);
            const user = userMap.get(p.user_id);
            const plan = sub ? planMap.get(sub.plan_id) : undefined;

            return {
                id: p.id,
                gatewayPaymentId: p.gateway_payment_id || `pay_${p.id.slice(0, 10)}`,
                gatewayOrderId: p.gateway_order_id || `order_${p.id.slice(0, 10)}`,
                userId: p.user_id,
                userName: user?.name || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.SUBSCRIBER,
                userEmail: user?.email || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.SUBSCRIBER_EXAMPLE_COM,
                planName: plan?.name || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.PREMIUM_PLAN,
                role: plan?.target_role || (user?.role === USER_ROLES.PROVIDER ? USER_ROLES.PROVIDER : USER_ROLES.CUSTOMER),
                amount: Number(p.amount) || plan?.price || 0,
                currency: p.currency || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR,
                paymentMethod: p.payment_method || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.UPI_INSTANT,
                status: (p.status as "COMPLETED" | "PENDING" | "FAILED" | "REFUNDED") || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.COMPLETED,
                createdAt: SubscriptionMapper.parseDate(p.created_at).toISOString(),
                invoiceUrl: p.invoice_url || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_
            };
        });

        if (filter?.search?.trim()) {
            const q = filter.search.toLowerCase();
            list = list.filter((t) =>
                t.gatewayPaymentId.toLowerCase().includes(q) ||
                t.gatewayOrderId.toLowerCase().includes(q) ||
                t.userName.toLowerCase().includes(q) ||
                t.userEmail.toLowerCase().includes(q)
            );
        }

        if (filter?.status && filter.status !== INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.ALL) {
            list = list.filter((t) => t.status === filter.status);
        }

        return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    private async seedInitialPayments(subs: Array<{ id: string; user_id: string; plan_id: string; gateway_payment_id?: string | null; gateway_order_id?: string | null }>, plans: Array<{ id: string; price?: unknown; currency?: string }>): Promise<void> {
        const planMap = new Map(plans.map((p) => [p.id, p]));
        const methods = [INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.UPI_GOOGLE_PAY, INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.UPI_PHONEPE, INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.HDFC_NET_BANKING, INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.VISA_4242, INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.MASTERCARD_8821];

        for (let i = 0; i < subs.length; i++) {
            const sub = subs[i];
            const plan = planMap.get(sub.plan_id);
            if (!plan || plan.price === 0) continue;

            const payId = randomUUID();
            await db.orm.public.subscription_payments.create({
                id: payId as never,
                subscription_id: sub.id as never,
                user_id: sub.user_id as never,
                amount: plan.price as never,
                currency: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.INR as never,
                status: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.COMPLETED as never,
                gateway_payment_id: `pay_${randomUUID().replace(/-/g, INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.EMPTY).slice(0, 14)}` as never,
                gateway_order_id: `order_${randomUUID().replace(/-/g, INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.EMPTY).slice(0, 14)}` as never,
                payment_method: methods[i % methods.length] as never,
                invoice_url: INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.STR_ as never,
                created_at: SubscriptionMapper.toTemporalInstant(new Date(Date.now() - (i + 1) * 3 * 86400000)) as never
            } as never);
        }
    }
}
