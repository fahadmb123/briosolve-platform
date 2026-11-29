import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { subscriptionService } from "../services/subscription.service";
import type {
    PlanTargetRole,
    UserSubscriptionDetail,
    AdminPlanItem,
    AdminSubscriptionTransaction,
    VerifySubscriptionPaymentPayload
} from "../types/subscription.types";

export const useMySubscription = (options?: { enabled?: boolean }) => {
    return useQuery<UserSubscriptionDetail>({
        queryKey: ["mySubscription"],
        queryFn: () => subscriptionService.getMySubscription(),
        enabled: options?.enabled ?? true,
        staleTime: 1000 * 60 * 5
    });
};

export const useSubscriptionPlans = (targetRole?: PlanTargetRole, options?: { enabled?: boolean }) => {
    return useQuery<AdminPlanItem[]>({
        queryKey: ["subscriptionPlans", targetRole],
        queryFn: () => subscriptionService.getPlans(targetRole),
        enabled: options?.enabled ?? true,
        staleTime: 1000 * 60 * 10
    });
};

export const useMyInvoices = (options?: { enabled?: boolean }) => {
    return useQuery<AdminSubscriptionTransaction[]>({
        queryKey: ["mySubscriptionInvoices"],
        queryFn: () => subscriptionService.getMyInvoices(),
        enabled: options?.enabled ?? true,
        staleTime: 1000 * 60 * 5
    });
};

export const useSubscribeFree = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (planId: string) => subscriptionService.subscribeFree(planId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["mySubscription"] });
            queryClient.invalidateQueries({ queryKey: ["mySubscriptionInvoices"] });
        }
    });
};

export const useCreateSubscriptionOrder = () => {
    return useMutation({
        mutationFn: (planId: string) => subscriptionService.createSubscriptionOrder(planId)
    });
};

export const useVerifySubscriptionPayment = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload: VerifySubscriptionPaymentPayload) => subscriptionService.verifySubscriptionPayment(payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["mySubscription"] });
            queryClient.invalidateQueries({ queryKey: ["mySubscriptionInvoices"] });
        }
    });
};

export const useSubscription = () => {
    const { data: subscription, isLoading, isError, refetch } = useMySubscription();

    const hasFeature = (code: string): boolean => {
        if (!subscription?.features) return false;
        const feat = subscription.features.find((f) => f.code === code);
        return Boolean(feat && feat.value !== "false" && feat.value !== "0" && feat.value !== "");
    };

    const getLimit = (code: string): number => {
        if (!subscription?.features) return 0;
        const feat = subscription.features.find((f) => f.code === code);
        return feat?.limitValue ?? (feat?.value ? Number(feat.value) : 0) ?? 0;
    };

    return {
        subscription,
        tier: subscription?.tier ?? "FREE",
        isActive: subscription?.hasActiveSubscription ?? false,
        status: subscription?.status ?? "FREE",
        hasFeature,
        getLimit,
        isLoading,
        isError,
        refetch
    };
};
