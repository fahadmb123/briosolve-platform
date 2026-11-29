import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AdminSubscriptionsSubnav from '../../components/AdminSubscriptionsSubnav';
import { AdminSubscriptionPlans } from '../../components/AdminSubscriptionPlans';
import { AdminSubscribersList } from '../../components/AdminSubscribersList';
import { AdminSubscriptionTransactions } from '../../components/AdminSubscriptionTransactions';
import { AdminPlanEditModal } from '../../components/AdminPlanEditModal';
import { AdminSubscriberDetailModal } from '../../components/AdminSubscriberDetailModal';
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
        description: 'Standard access to request quotes and book verified service providers.',
        isActive: true,
        features: [
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Smart Assistant Access', valueType: 'NUMERIC', value: '0' },
            { id: 'f2', code: 'cold_provider_messaging', name: 'Direct Provider Outreach', valueType: 'BOOLEAN', value: 'false' },
            { id: 'f3', code: 'emergency_requests', name: 'Emergency Urgent Dispatch', valueType: 'BOOLEAN', value: 'false' }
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
        description: 'Enhanced tier with AI diagnostics, direct provider calling, and priority matching.',
        isActive: true,
        features: [
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Smart Assistant Access', valueType: 'NUMERIC', value: '50000' },
            { id: 'f2', code: 'cold_provider_messaging', name: 'Direct Provider Outreach', valueType: 'BOOLEAN', value: 'true' },
            { id: 'f3', code: 'emergency_requests', name: 'Emergency Urgent Dispatch', valueType: 'BOOLEAN', value: 'true' }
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
        description: 'VIP marketplace experience with unlimited AI, dedicated concierge, and zero booking fees.',
        isActive: true,
        features: [
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Smart Assistant Access', valueType: 'NUMERIC', value: '-1' },
            { id: 'f2', code: 'cold_provider_messaging', name: 'Direct Provider Outreach', valueType: 'BOOLEAN', value: 'true' },
            { id: 'f3', code: 'emergency_requests', name: 'Emergency Urgent Dispatch', valueType: 'BOOLEAN', value: 'true' }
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
        description: 'Starter tier for new trade specialists with basic directory catalog listing.',
        isActive: true,
        features: [
            { id: 'f4', code: 'provider_services_limit', name: 'Max Services Offered', valueType: 'NUMERIC', value: '3' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Demanded Services & Insights', valueType: 'NUMERIC', value: '0' },
            { id: 'f5', code: 'commission_rate', name: 'Marketplace Platform Commission', valueType: 'TEXT', value: '15%' },
            { id: 'f6', code: 'verified_badge', name: 'Verified Pro Seal Badge', valueType: 'BOOLEAN', value: 'false' },
            { id: 'f7', code: 'featured_listing', name: 'Top Ranked Directory Placement', valueType: 'BOOLEAN', value: 'false' }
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
        description: 'Accelerate your trade business with AI insights, lower commission, and 15 catalog services.',
        isActive: true,
        features: [
            { id: 'f4', code: 'provider_services_limit', name: 'Max Services Offered', valueType: 'NUMERIC', value: '15' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Demanded Services & Insights', valueType: 'NUMERIC', value: '50000' },
            { id: 'f5', code: 'commission_rate', name: 'Marketplace Platform Commission', valueType: 'TEXT', value: '8%' },
            { id: 'f6', code: 'verified_badge', name: 'Verified Pro Seal Badge', valueType: 'BOOLEAN', value: 'true' },
            { id: 'f7', code: 'featured_listing', name: 'Top Ranked Directory Placement', valueType: 'BOOLEAN', value: 'false' }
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
        description: 'Ultimate power tools for enterprise agencies: unlimited services, top ranking, and lowest 3% fee.',
        isActive: true,
        features: [
            { id: 'f4', code: 'provider_services_limit', name: 'Max Services Offered', valueType: 'NUMERIC', value: '-1' },
            { id: 'f1', code: 'ai_assistant_access', name: 'AI Demanded Services & Insights', valueType: 'NUMERIC', value: '-1' },
            { id: 'f5', code: 'commission_rate', name: 'Marketplace Platform Commission', valueType: 'TEXT', value: '3%' },
            { id: 'f6', code: 'verified_badge', name: 'Verified Pro Seal Badge', valueType: 'BOOLEAN', value: 'true' },
            { id: 'f7', code: 'featured_listing', name: 'Top Ranked Directory Placement', valueType: 'BOOLEAN', value: 'true' }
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
    const [subscribers, setSubscribers] = useState<AdminSubscriberItem[]>(INITIAL_SUBSCRIBERS);
    const [transactions] = useState<AdminSubscriptionTransaction[]>(INITIAL_TRANSACTIONS);

    const [editingPlan, setEditingPlan] = useState<AdminPlanItem | null>(null);
    const [selectedSubscriber, setSelectedSubscriber] = useState<AdminSubscriberItem | null>(null);

    const handleTabChange = (tab: 'plans' | 'subscribers' | 'transactions') => {
        setSearchParams({ tab });
    };

    const handleSavePlan = (updated: AdminPlanItem) => {
        setPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    };

    const handleCancelSubscription = (subId: string) => {
        setSubscribers((prev) =>
            prev.map((s) => (s.id === subId ? { ...s, status: 'CANCELED', cancelAtPeriodEnd: true } : s))
        );
    };

    const handleExtendPeriod = (subId: string, days: number) => {
        setSubscribers((prev) =>
            prev.map((s) => {
                if (s.id !== subId) return s;
                const currentEnd = new Date(s.currentPeriodEnd).getTime();
                const nextEnd = new Date(currentEnd + days * 86400000).toISOString();
                return { ...s, currentPeriodEnd: nextEnd, status: 'ACTIVE' };
            })
        );
    };

    const activeCount = subscribers.filter((s) => s.status === 'ACTIVE').length;
    const mrr = subscribers
        .filter((s) => s.status === 'ACTIVE')
        .reduce((sum, s) => sum + s.price, 0);

    return (
        <div className="app-content">
            <div className="flex justify-between items-center flex-wrap gap-4 mb-4">
                <div>
                    <h1 className="font-extrabold tracking-tight mb-1" style={{ fontSize: '2rem' }}>
                        Subscription Management
                    </h1>
                    <p className="text-secondary text-sm mb-0">
                        Oversee marketplace subscription tiers, configure feature limits, manage active memberships, and audit payment receipts.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        className="btn btn-secondary text-xs"
                        onClick={() => window.location.reload()}
                    >
                        <i className="fas fa-sync-alt mr-1.5"></i> Refresh
                    </button>
                </div>
            </div>

            <div className="admin-subscription-kpi-grid">
                <div className="admin-subscription-kpi-card">
                    <div className="admin-subscription-kpi-icon primary">
                        <i className="fas fa-users-crown"></i>
                    </div>
                    <div className="admin-subscription-kpi-value">{activeCount}</div>
                    <div className="admin-subscription-kpi-label">Active Subscribers</div>
                    <span className="admin-subscription-kpi-badge positive">
                        <i className="fas fa-arrow-up text-[10px]"></i> +14.2% this month
                    </span>
                </div>

                <div className="admin-subscription-kpi-card">
                    <div className="admin-subscription-kpi-icon emerald">
                        <i className="fas fa-indian-rupee-sign"></i>
                    </div>
                    <div className="admin-subscription-kpi-value">₹{mrr.toLocaleString()}</div>
                    <div className="admin-subscription-kpi-label">Monthly Recurring Revenue</div>
                    <span className="admin-subscription-kpi-badge positive">
                        <i className="fas fa-arrow-up text-[10px]"></i> +18.5% revenue
                    </span>
                </div>

                <div className="admin-subscription-kpi-card">
                    <div className="admin-subscription-kpi-icon indigo">
                        <i className="fas fa-chart-pie"></i>
                    </div>
                    <div className="admin-subscription-kpi-value">
                        {subscribers.filter((s) => s.role === 'CUSTOMER').length}C /{' '}
                        {subscribers.filter((s) => s.role === 'PROVIDER').length}P
                    </div>
                    <div className="admin-subscription-kpi-label">Customer vs Provider Split</div>
                    <span className="admin-subscription-kpi-badge neutral">
                        Balanced ratio
                    </span>
                </div>

                <div className="admin-subscription-kpi-card">
                    <div className="admin-subscription-kpi-icon amber">
                        <i className="fas fa-shield-alt"></i>
                    </div>
                    <div className="admin-subscription-kpi-value">97.8%</div>
                    <div className="admin-subscription-kpi-label">Retention & Health</div>
                    <span className="admin-subscription-kpi-badge positive">
                        Low churn (2.2%)
                    </span>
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
                <AdminSubscriptionPlans plans={plans} onEditPlan={(p) => setEditingPlan(p)} />
            )}

            {activeTab === 'subscribers' && (
                <AdminSubscribersList
                    subscribers={subscribers}
                    onSelectSubscriber={(s) => setSelectedSubscriber(s)}
                />
            )}

            {activeTab === 'transactions' && (
                <AdminSubscriptionTransactions transactions={transactions} />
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
