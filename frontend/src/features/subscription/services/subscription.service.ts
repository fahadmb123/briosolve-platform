import { apiClient } from "../../../shared/api/Client";
import type {
    AdminPlanItem,
    AdminSubscriberItem,
    AdminSubscriptionTransaction,
    PlanTargetRole,
    UserSubscriptionDetail,
    SubscriptionOrderResponse,
    VerifySubscriptionPaymentPayload
} from "../types/subscription.types";

interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export const subscriptionService = {
    async getPlans(targetRole?: PlanTargetRole): Promise<AdminPlanItem[]> {
        const response = await apiClient.get<ApiResponse<AdminPlanItem[]>>("/api/subscription/plans", {
            params: { targetRole, activeOnly: true }
        });
        return response.data.data;
    },

    async getAdminPlans(targetRole?: PlanTargetRole): Promise<AdminPlanItem[]> {
        const response = await apiClient.get<ApiResponse<AdminPlanItem[]>>("/api/subscription/admin/plans", {
            params: targetRole ? { targetRole } : undefined
        });
        return response.data.data;
    },

    async updateAdminPlan(plan: AdminPlanItem): Promise<AdminPlanItem> {
        const response = await apiClient.put<ApiResponse<AdminPlanItem>>(
            `/api/subscription/admin/plans/${plan.id}`,
            {
                name: plan.name,
                price: plan.price,
                description: plan.description,
                isActive: plan.isActive,
                features: plan.features.map((f) => ({
                    code: f.code,
                    value: f.value,
                    limitValue: f.valueType === "NUMERIC" ? Number(f.value) : null
                }))
            }
        );
        return response.data.data;
    },

    async getAdminSubscribers(params?: {
        search?: string;
        role?: string;
        tier?: string;
        status?: string;
    }): Promise<AdminSubscriberItem[]> {
        const response = await apiClient.get<ApiResponse<AdminSubscriberItem[]>>(
            "/api/subscription/admin/subscribers",
            { params }
        );
        return response.data.data;
    },

    async cancelAdminSubscription(subscriptionId: string): Promise<AdminSubscriberItem> {
        const response = await apiClient.patch<ApiResponse<AdminSubscriberItem>>(
            `/api/subscription/admin/subscribers/${subscriptionId}/cancel`
        );
        return response.data.data;
    },

    async extendAdminSubscription(subscriptionId: string, days: number): Promise<AdminSubscriberItem> {
        const response = await apiClient.patch<ApiResponse<AdminSubscriberItem>>(
            `/api/subscription/admin/subscribers/${subscriptionId}/extend`,
            { days }
        );
        return response.data.data;
    },

    async getAdminTransactions(params?: {
        search?: string;
        status?: string;
    }): Promise<AdminSubscriptionTransaction[]> {
        const response = await apiClient.get<ApiResponse<AdminSubscriptionTransaction[]>>(
            "/api/subscription/admin/transactions",
            { params }
        );
        return response.data.data;
    },

    async getMySubscription(): Promise<UserSubscriptionDetail> {
        const response = await apiClient.get<ApiResponse<UserSubscriptionDetail>>(
            "/api/subscription/me"
        );
        return response.data.data;
    },

    async getMyInvoices(): Promise<AdminSubscriptionTransaction[]> {
        const response = await apiClient.get<ApiResponse<AdminSubscriptionTransaction[]>>(
            "/api/subscription/invoices"
        );
        return response.data.data;
    },

    async subscribeFree(planId: string): Promise<UserSubscriptionDetail> {
        const response = await apiClient.post<ApiResponse<UserSubscriptionDetail>>(
            "/api/subscription/subscribe-free",
            { planId }
        );
        return response.data.data;
    },

    async createSubscriptionOrder(planId: string): Promise<SubscriptionOrderResponse> {
        const response = await apiClient.post<ApiResponse<SubscriptionOrderResponse>>(
            "/api/subscription/create-order",
            { planId }
        );
        return response.data.data;
    },

    async verifySubscriptionPayment(payload: VerifySubscriptionPaymentPayload): Promise<UserSubscriptionDetail> {
        const response = await apiClient.post<ApiResponse<UserSubscriptionDetail>>(
            "/api/subscription/verify-payment",
            payload
        );
        return response.data.data;
    }
};
