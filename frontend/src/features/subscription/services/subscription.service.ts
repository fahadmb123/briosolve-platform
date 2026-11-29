import { apiClient } from "../../../shared/api/Client";
import type { AdminPlanItem, PlanTargetRole } from "../types/subscription.types";

interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export const subscriptionService = {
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
    }
};
