import { create } from "zustand";
import { subscriptionService } from "../services/subscription.service";
import type { UserSubscriptionDetail } from "../types/subscription.types";

interface ISubscriptionState {
    subscription: UserSubscriptionDetail | null;
    isLoading: boolean;
    isError: boolean;
    hasLoaded: boolean;
    fetchSubscription: (force?: boolean) => Promise<UserSubscriptionDetail | null>;
    setSubscription: (sub: UserSubscriptionDetail | null) => void;
    clearSubscription: () => void;
}

export const useSubscriptionStore = create<ISubscriptionState>()((set, get) => ({
    subscription: null,
    isLoading: false,
    isError: false,
    hasLoaded: false,

    setSubscription: (subscription) =>
        set({
            subscription,
            hasLoaded: true,
            isLoading: false,
            isError: false
        }),

    clearSubscription: () =>
        set({
            subscription: null,
            isLoading: false,
            isError: false,
            hasLoaded: false
        }),

    fetchSubscription: async (force = false) => {
        const { hasLoaded, isLoading, subscription } = get();
        if (hasLoaded && !force && subscription) {
            return subscription;
        }
        if (isLoading && !force) {
            return subscription;
        }

        set({ isLoading: true, isError: false });
        try {
            const data = await subscriptionService.getMySubscription();
            set({
                subscription: data,
                isLoading: false,
                isError: false,
                hasLoaded: true
            });
            return data;
        } catch {
            set({
                isLoading: false,
                isError: true,
                hasLoaded: true
            });
            return null;
        }
    }
}));
