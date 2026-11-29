import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import AdminSubscriptionsSubnav from '../../components/AdminSubscriptionsSubnav';
import { AdminSubscriptionPlans } from '../../components/AdminSubscriptionPlans';
import { AdminSubscriptionPlansSkeleton } from '../../components/AdminSubscriptionPlansSkeleton';
import { AdminSubscribersList } from '../../components/AdminSubscribersList';
import { AdminSubscriptionTransactions } from '../../components/AdminSubscriptionTransactions';
import { AdminPlanEditModal } from '../../components/AdminPlanEditModal';
import { AdminSubscriberDetailModal } from '../../components/AdminSubscriberDetailModal';
import { AdminNoData } from '../../../../shared/components/ui/AdminNoData';
import { subscriptionService } from '../../services/subscription.service';
import type {
    AdminPlanItem,
    AdminSubscriberItem,
    AdminSubscriptionTransaction
} from '../../types/subscription.types';
import './AdminSubscriptionsPage.css';

const INITIAL_PLANS: AdminPlanItem[] = [
    {
        id: 'cust-free',
        name: 'Customer Free',
        tier: 'FREE',
        targetRole: 'CUSTOMER',
        billingPeriod: 'MONTHLY',
        price: 0,
        currency: 'INR',
        description: 'Standard quote requests and text chat. Voice and video calls are locked until upgraded.',
        isActive: true,
        features: [
            { id: 'f2', code: 'voice_video_calling', name: 'Voice & Video Call Access', valueType: 'BOOLEAN', value: 'false' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Monthly Tokens', valueType: 'NUMERIC', value: '0' },
            { id: 'f3', code: 'ai_sessions_limit', name: 'AI Max Chat Sessions', valueType: 'NUMERIC', value: '0' },
            { id: 'f4', code: 'ai_context_length', name: 'AI Context Memory Length', valueType: 'NUMERIC', value: '0' }
        ]
    },
    {
        id: 'cust-plus',
        name: 'Customer Plus',
        tier: 'PLUS',
        targetRole: 'CUSTOMER',
        billingPeriod: 'MONTHLY',
        price: 499,
        currency: 'INR',
        description: 'Unlocks voice and video calls with providers, plus 50,000 monthly AI assistant tokens.',
        isActive: true,
        features: [
            { id: 'f2', code: 'voice_video_calling', name: 'Voice & Video Call Access', valueType: 'BOOLEAN', value: 'true' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Monthly Tokens', valueType: 'NUMERIC', value: '50000' },
            { id: 'f3', code: 'ai_sessions_limit', name: 'AI Max Chat Sessions', valueType: 'NUMERIC', value: '10' },
            { id: 'f4', code: 'ai_context_length', name: 'AI Context Memory Length', valueType: 'NUMERIC', value: '10' }
        ]
    },
    {
        id: 'cust-premium',
        name: 'Customer Premium',
        tier: 'PREMIUM',
        targetRole: 'CUSTOMER',
        billingPeriod: 'MONTHLY',
        price: 999,
        currency: 'INR',
        description: 'Unlimited voice and video calls, unlimited AI assistant tokens, and dedicated priority support.',
        isActive: true,
        features: [
            { id: 'f2', code: 'voice_video_calling', name: 'Voice & Video Call Access', valueType: 'BOOLEAN', value: 'true' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Monthly Tokens', valueType: 'NUMERIC', value: '-1' },
            { id: 'f3', code: 'ai_sessions_limit', name: 'AI Max Chat Sessions', valueType: 'NUMERIC', value: '-1' },
            { id: 'f4', code: 'ai_context_length', name: 'AI Context Memory Length', valueType: 'NUMERIC', value: '30' }
        ]
    },
    {
        id: 'prov-free',
        name: 'Provider Free',
        tier: 'FREE',
        targetRole: 'PROVIDER',
        billingPeriod: 'MONTHLY',
        price: 0,
        currency: 'INR',
        description: 'Starter tier for new trade specialists with basic directory catalog listing (up to 3 services).',
        isActive: true,
        features: [
            { id: 'f5', code: 'provider_services_limit', name: 'Max Services on Profile', valueType: 'NUMERIC', value: '3' },
            { id: 'f6', code: 'verified_badge', name: 'Verified Pro Badge', valueType: 'BOOLEAN', value: 'false' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Monthly Tokens', valueType: 'NUMERIC', value: '0' },
            { id: 'f3', code: 'ai_sessions_limit', name: 'AI Max Chat Sessions', valueType: 'NUMERIC', value: '0' },
            { id: 'f4', code: 'ai_context_length', name: 'AI Context Memory Length', valueType: 'NUMERIC', value: '0' }
        ]
    },
    {
        id: 'prov-pro',
        name: 'Provider Pro',
        tier: 'PRO',
        targetRole: 'PROVIDER',
        billingPeriod: 'MONTHLY',
        price: 1499,
        currency: 'INR',
        description: 'Accelerate your trade business with AI insights, verified trust badge, and 15 catalog services.',
        isActive: true,
        features: [
            { id: 'f5', code: 'provider_services_limit', name: 'Max Services on Profile', valueType: 'NUMERIC', value: '15' },
            { id: 'f6', code: 'verified_badge', name: 'Verified Pro Badge', valueType: 'BOOLEAN', value: 'true' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Monthly Tokens', valueType: 'NUMERIC', value: '50000' },
            { id: 'f3', code: 'ai_sessions_limit', name: 'AI Max Chat Sessions', valueType: 'NUMERIC', value: '15' },
            { id: 'f4', code: 'ai_context_length', name: 'AI Context Memory Length', valueType: 'NUMERIC', value: '15' }
        ]
    },
    {
        id: 'prov-premium',
        name: 'Provider Premium',
        tier: 'PREMIUM',
        targetRole: 'PROVIDER',
        billingPeriod: 'MONTHLY',
        price: 2999,
        currency: 'INR',
        description: 'Ultimate power tools for enterprise agencies: unlimited services, verified badge, and unlimited AI assistant.',
        isActive: true,
        features: [
            { id: 'f5', code: 'provider_services_limit', name: 'Max Services on Profile', valueType: 'NUMERIC', value: '-1' },
            { id: 'f6', code: 'verified_badge', name: 'Verified Pro Badge', valueType: 'BOOLEAN', value: 'true' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Monthly Tokens', valueType: 'NUMERIC', value: '-1' },
            { id: 'f3', code: 'ai_sessions_limit', name: 'AI Max Chat Sessions', valueType: 'NUMERIC', value: '-1' },
            { id: 'f4', code: 'ai_context_length', name: 'AI Context Memory Length', valueType: 'NUMERIC', value: '30' }
        ]
    }
];

const INITIAL_SUBSCRIBERS: AdminSubscriberItem[] = [
    {
        id: 'sub-1',
        userId: 'u-101',
        userName: 'Aarav Sharma',
        userEmail: 'aarav.sharma@example.com',
        role: 'CUSTOMER',
        planId: 'cust-plus',
        planName: 'Customer Plus',
        planTier: 'PLUS',
        status: 'ACTIVE',
        billingPeriod: 'MONTHLY',
        price: 499,
        currentPeriodStart: new Date(Date.now() - 12 * 86400000).toISOString(),
        currentPeriodEnd: new Date(Date.now() + 18 * 86400000).toISOString(),
        cancelAtPeriodEnd: false,
        gatewaySubscriptionId: 'sub_N9xL92aBcD1',
        tokensUsed: 14200,
        tokensLimit: 50000,
        requestsCount: 28,
        createdAt: new Date(Date.now() - 42 * 86400000).toISOString()
    },
    {
        id: 'sub-2',
        userId: 'u-102',
        userName: 'Rajesh Electricals',
        userEmail: 'rajesh.electric@example.com',
        role: 'PROVIDER',
        planId: 'prov-pro',
        planName: 'Provider Pro',
        planTier: 'PRO',
        status: 'ACTIVE',
        billingPeriod: 'MONTHLY',
        price: 1499,
        currentPeriodStart: new Date(Date.now() - 8 * 86400000).toISOString(),
        currentPeriodEnd: new Date(Date.now() + 22 * 86400000).toISOString(),
        cancelAtPeriodEnd: false,
        gatewaySubscriptionId: 'sub_M7yZ88aKpL2',
        tokensUsed: 31800,
        tokensLimit: 50000,
        requestsCount: 64,
        createdAt: new Date(Date.now() - 68 * 86400000).toISOString()
    },
    {
        id: 'sub-3',
        userId: 'u-103',
        userName: 'Priya Patel',
        userEmail: 'priya.patel@example.com',
        role: 'CUSTOMER',
        planId: 'cust-premium',
        planName: 'Customer Premium',
        planTier: 'PREMIUM',
        status: 'ACTIVE',
        billingPeriod: 'MONTHLY',
        price: 999,
        currentPeriodStart: new Date(Date.now() - 25 * 86400000).toISOString(),
        currentPeriodEnd: new Date(Date.now() + 5 * 86400000).toISOString(),
        cancelAtPeriodEnd: false,
        gatewaySubscriptionId: 'sub_L5xQ44nMkP3',
        tokensUsed: 78900,
        tokensLimit: -1,
        requestsCount: 142,
        createdAt: new Date(Date.now() - 95 * 86400000).toISOString()
    },
    {
        id: 'sub-4',
        userId: 'u-104',
        userName: 'Vikram Apex HVAC',
        userEmail: 'vikram.hvac@example.com',
        role: 'PROVIDER',
        planId: 'prov-premium',
        planName: 'Provider Premium',
        planTier: 'PREMIUM',
        status: 'ACTIVE',
        billingPeriod: 'MONTHLY',
        price: 2999,
        currentPeriodStart: new Date(Date.now() - 14 * 86400000).toISOString(),
        currentPeriodEnd: new Date(Date.now() + 16 * 86400000).toISOString(),
        cancelAtPeriodEnd: false,
        gatewaySubscriptionId: 'sub_K3wR11pQrS4',
        tokensUsed: 124500,
        tokensLimit: -1,
        requestsCount: 215,
        createdAt: new Date(Date.now() - 120 * 86400000).toISOString()
    },
    {
        id: 'sub-5',
        userId: 'u-105',
        userName: 'Ananya Roy',
        userEmail: 'ananya.roy@example.com',
        role: 'CUSTOMER',
        planId: 'cust-plus',
        planName: 'Customer Plus',
        planTier: 'PLUS',
        status: 'CANCELED',
        billingPeriod: 'MONTHLY',
        price: 499,
        currentPeriodStart: new Date(Date.now() - 35 * 86400000).toISOString(),
        currentPeriodEnd: new Date(Date.now() - 5 * 86400000).toISOString(),
        cancelAtPeriodEnd: true,
        gatewaySubscriptionId: 'sub_H1vT99xXyZ5',
        tokensUsed: 9300,
        tokensLimit: 50000,
        requestsCount: 19,
        createdAt: new Date(Date.now() - 65 * 86400000).toISOString()
    }
];

const INITIAL_TRANSACTIONS: AdminSubscriptionTransaction[] = [
    {
        id: 'tx-1',
        gatewayPaymentId: 'pay_OwK192kZLm8',
        gatewayOrderId: 'order_N9xL92aBcD1',
        userId: 'u-104',
        userName: 'Vikram Apex HVAC',
        userEmail: 'vikram.hvac@example.com',
        planName: 'Provider Premium',
        role: 'PROVIDER',
        amount: 2999,
        currency: 'INR',
        paymentMethod: 'UPI (Google Pay)',
        status: 'PAID',
        createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
        invoiceUrl: '#'
    },
    {
        id: 'tx-2',
        gatewayPaymentId: 'pay_M8vK11aBcD2',
        gatewayOrderId: 'order_M7yZ88aKpL2',
        userId: 'u-102',
        userName: 'Rajesh Electricals',
        userEmail: 'rajesh.electric@example.com',
        planName: 'Provider Pro',
        role: 'PROVIDER',
        amount: 1499,
        currency: 'INR',
        paymentMethod: 'HDFC Net Banking',
        status: 'PAID',
        createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
        invoiceUrl: '#'
    },
    {
        id: 'tx-3',
        gatewayPaymentId: 'pay_L7uJ22cDeF3',
        gatewayOrderId: 'order_L5xQ44nMkP3',
        userId: 'u-103',
        userName: 'Priya Patel',
        userEmail: 'priya.patel@example.com',
        planName: 'Customer Premium',
        role: 'CUSTOMER',
        amount: 999,
        currency: 'INR',
        paymentMethod: 'Visa •••• 4242',
        status: 'PAID',
        createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
        invoiceUrl: '#'
    },
    {
        id: 'tx-4',
        gatewayPaymentId: 'pay_K6tH33eFgH4',
        gatewayOrderId: 'order_N9xL92aBcD1',
        userId: 'u-101',
        userName: 'Aarav Sharma',
        userEmail: 'aarav.sharma@example.com',
        planName: 'Customer Plus',
        role: 'CUSTOMER',
        amount: 499,
        currency: 'INR',
        paymentMethod: 'UPI (PhonePe)',
        status: 'PAID',
        createdAt: new Date(Date.now() - 12 * 86400000).toISOString(),
        invoiceUrl: '#'
    }
];

export default function AdminSubscriptionsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = (searchParams.get('tab') as 'plans' | 'subscribers' | 'transactions') || 'plans';

    const [plans, setPlans] = useState<AdminPlanItem[]>(INITIAL_PLANS);
    const [isLoadingPlans, setIsLoadingPlans] = useState(false);
    const [subscribers, setSubscribers] = useState<AdminSubscriberItem[]>(INITIAL_SUBSCRIBERS);
    const [isLoadingSubscribers, setIsLoadingSubscribers] = useState(false);
    const [transactions, setTransactions] = useState<AdminSubscriptionTransaction[]>(INITIAL_TRANSACTIONS);
    const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);

    const [editingPlan, setEditingPlan] = useState<AdminPlanItem | null>(null);
    const [selectedSubscriber, setSelectedSubscriber] = useState<AdminSubscriberItem | null>(null);

    const loadPlans = useCallback(async () => {
        setIsLoadingPlans(true);
        try {
            const data = await subscriptionService.getAdminPlans();
            if (Array.isArray(data) && data.length > 0) {
                setPlans(data);
            }
        } catch {
        } finally {
            setIsLoadingPlans(false);
        }
    }, []);

    const loadSubscribers = useCallback(async () => {
        setIsLoadingSubscribers(true);
        try {
            const data = await subscriptionService.getAdminSubscribers();
            if (Array.isArray(data)) {
                setSubscribers(data);
            }
        } catch {
        } finally {
            setIsLoadingSubscribers(false);
        }
    }, []);

    const loadTransactions = useCallback(async () => {
        setIsLoadingTransactions(true);
        try {
            const data = await subscriptionService.getAdminTransactions();
            if (Array.isArray(data)) {
                setTransactions(data);
            }
        } catch {
        } finally {
            setIsLoadingTransactions(false);
        }
    }, []);

    const loadAll = useCallback(() => {
        loadPlans();
        loadSubscribers();
        loadTransactions();
    }, [loadPlans, loadSubscribers, loadTransactions]);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const handleTabChange = (tab: 'plans' | 'subscribers' | 'transactions') => {
        setSearchParams({ tab });
    };

    const handleSavePlan = async (updated: AdminPlanItem) => {
        try {
            const saved = await subscriptionService.updateAdminPlan(updated);
            setPlans((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
            toast.success('Subscription plan updated successfully');
        } catch {
            setPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
            toast.error('Failed to update subscription plan');
        }
    };

    const handleCancelSubscription = async (subId: string) => {
        try {
            const updated = await subscriptionService.cancelAdminSubscription(subId);
            setSubscribers((prev) =>
                prev.map((s) => (s.id === subId ? (updated || { ...s, status: 'CANCELED', cancelAtPeriodEnd: true }) : s))
            );
            toast.success('Subscription canceled successfully');
        } catch {
            setSubscribers((prev) =>
                prev.map((s) => (s.id === subId ? { ...s, status: 'CANCELED', cancelAtPeriodEnd: true } : s))
            );
            toast.error('Failed to cancel subscription on server');
        }
    };

    const handleExtendPeriod = async (subId: string, days: number) => {
        try {
            const updated = await subscriptionService.extendAdminSubscription(subId, days);
            setSubscribers((prev) =>
                prev.map((s) => (s.id === subId ? (updated || { ...s, status: 'ACTIVE' }) : s))
            );
            toast.success(`Subscription extended by ${days} days`);
        } catch {
            setSubscribers((prev) =>
                prev.map((s) => {
                    if (s.id !== subId) return s;
                    const currentEnd = new Date(s.currentPeriodEnd).getTime();
                    const nextEnd = new Date(currentEnd + days * 86400000).toISOString();
                    return { ...s, currentPeriodEnd: nextEnd, status: 'ACTIVE' };
                })
            );
            toast.error('Failed to extend subscription on server');
        }
    };

    const isRefreshing = isLoadingPlans || isLoadingSubscribers || isLoadingTransactions;

    return (
        <div className="app-content admin-subscription-container">
            <div className="admin-sub-page-header">
                <div>
                    <h1 className="admin-sub-title">
                        Subscription Management
                    </h1>
                    <p className="admin-sub-description">
                        Oversee marketplace subscription tiers, configure feature limits, manage active memberships, and audit payment receipts.
                    </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                        type="button"
                        className="btn btn-secondary text-xs"
                        onClick={loadAll}
                    >
                        <i className={`fas fa-sync-alt ${isRefreshing ? 'fa-spin' : ''}`} style={{ marginRight: '6px' }}></i> Refresh
                    </button>
                </div>
            </div>

            <AdminSubscriptionsSubnav
                activeTab={activeTab}
                onTabChange={handleTabChange}
                plansCount={plans.length}
                subscribersCount={subscribers.length}
                transactionsCount={transactions.length}
            />

            {activeTab === 'plans' && (
                isLoadingPlans ? (
                    <AdminSubscriptionPlansSkeleton />
                ) : plans.length === 0 ? (
                    <div className="admin-table-card" style={{ position: 'relative', overflow: 'hidden' }}>
                        <AdminNoData
                            title="No Subscription Plans Found"
                            description="There are currently no active or configured subscription plans in the system."
                        />
                    </div>
                ) : (
                    <AdminSubscriptionPlans plans={plans} onEditPlan={(p) => setEditingPlan(p)} />
                )
            )}

            {activeTab === 'subscribers' && (
                <AdminSubscribersList
                    subscribers={subscribers}
                    isLoading={isLoadingSubscribers}
                    onSelectSubscriber={(s) => setSelectedSubscriber(s)}
                />
            )}

            {activeTab === 'transactions' && (
                <AdminSubscriptionTransactions
                    transactions={transactions}
                    isLoading={isLoadingTransactions}
                />
            )}

            <AdminPlanEditModal
                isOpen={Boolean(editingPlan)}
                onClose={() => setEditingPlan(null)}
                plan={editingPlan}
                onSave={handleSavePlan}
            />

            <AdminSubscriberDetailModal
                isOpen={Boolean(selectedSubscriber)}
                onClose={() => setSelectedSubscriber(null)}
                subscriber={selectedSubscriber}
                onCancelSubscription={handleCancelSubscription}
                onExtendPeriod={handleExtendPeriod}
            />
        </div>
    );
}
