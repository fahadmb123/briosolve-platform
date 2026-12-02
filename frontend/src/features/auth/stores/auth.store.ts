import { create } from "zustand";
import { getMe } from "../services/auth.service";
import type { Address } from "../../addresses";
import type { CustomerProfile, ProviderProfile } from "../../profiles";
import { UserStatus } from "../../../shared/constants/auth.constants";
import { useSubscriptionStore } from "../../subscription/stores/subscription.store";

export type UserRole =
    | "CUSTOMER"
    | "PROVIDER"
    | "ADMIN";

export interface IAuthUser {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    current_address_id: Address | null;
    status: UserStatus;
    phone?: string | null;
    email_verified: boolean;
    phone_verified: boolean;
    created_at: string;
    updated_at: string;
    customer_profile?: CustomerProfile | null;
    provider_profile?: ProviderProfile | null;
}

export interface IProviderVerifications {
    phone: boolean;
    email: boolean;
    identity: boolean;
    address: boolean;
    services:boolean
}

export interface ICustomerVerifications {
    phone: boolean;
    email: boolean;
    address: boolean;
}

export type IVerifications =
    | IProviderVerifications
    | ICustomerVerifications;

interface IAuthState {
    verifications:IVerifications | null
    isSuspended:boolean
    user: IAuthUser | null;
    profile: CustomerProfile | ProviderProfile | null;
    isAuthenticated: boolean;

    setSuspended: (suspended: boolean) => void;
    setUser: (user: IAuthUser) => void;
    setProfile: (profile: CustomerProfile | ProviderProfile | null) => void;
    clearAuth: () => void;
    fetchUser: () => Promise<void>;
}

export const useAuthStore = create<IAuthState>()((set) => ({
    verifications:null,
    isSuspended:false,
    user: null,
    profile: null,
    isAuthenticated: false,



    setSuspended: (suspended: boolean) =>
        set({
            isSuspended:suspended
        }),
    setUser: (user: IAuthUser) => {
        const isBlocked = user?.status === UserStatus.BLOCKED;
        const verifications: IVerifications =
            user.role === "PROVIDER"
                ? {
                    phone: user.phone_verified,
                    email: user.email_verified,
                    identity: user.provider_profile?.kyc_status === "APPROVED",
                    address: user.current_address_id !== null,
                    services: Boolean(
                        user.provider_profile?.services &&
                        user.provider_profile.services.length > 0
                    ),
                }
                : {
                    phone: user.phone_verified,
                    email: user.email_verified,
                    address: user.current_address_id !== null,
                };

        set({
            user,
            profile: user.customer_profile || user.provider_profile || null,
            verifications,
            isAuthenticated: !isBlocked,
            isSuspended: isBlocked,
        });
        if (!isBlocked) {
            useSubscriptionStore.getState().fetchSubscription();
        }
    },
        
    setProfile: (profile: CustomerProfile | ProviderProfile | null) =>
        set({
            profile,
        }),

    clearAuth: () => {
        useSubscriptionStore.getState().clearSubscription();
        set({
            user: null,
            profile: null,
            verifications: null,
            isAuthenticated: false,
            isSuspended: false,
        });
    },
    fetchUser: async () => {
        try {
            const response = await getMe();
            const userData = response.data;
            const isBlocked = userData?.status === UserStatus.BLOCKED;

            const verifications: IVerifications =
                userData.role === "PROVIDER"
                    ? {
                        phone: userData.phone_verified,
                        email: userData.email_verified,
                        identity: userData.provider_profile?.kyc_status === "APPROVED",
                        address: userData.current_address_id !== null,
                        services: Boolean(
                            userData.provider_profile?.services &&
                            userData.provider_profile.services.length > 0
                        ),
                    }
                    : {
                        phone: userData.phone_verified,
                        email: userData.email_verified,
                        address: userData.current_address_id !== null,
                    };


            set({
                user: userData,
                profile: userData.customer_profile || userData.provider_profile || null,
                verifications:verifications,
                isAuthenticated: !isBlocked,
                isSuspended: isBlocked,
            });
            if (!isBlocked) {
                useSubscriptionStore.getState().fetchSubscription();
            }
        } catch (err: unknown) {
            const errObj = err as { response?: { status?: number; data?: { code?: string } } };
            const isBlocked =
                errObj?.response?.data?.code === "BLOCKED_ACCOUNT" ||
                errObj?.response?.status === 403;
            set({
                user: null,
                profile: null,
                verifications: null,
                isAuthenticated: false,
                isSuspended: isBlocked,
            });
        }
    },
}));
