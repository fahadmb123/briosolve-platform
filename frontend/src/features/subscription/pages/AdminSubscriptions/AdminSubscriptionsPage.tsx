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



export default function AdminSubscriptionsPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = (searchParams.get('tab') as 'plans' | 'subscribers' | 'transactions') || 'plans';

    const [plans, setPlans] = useState<AdminPlanItem[]>([]);
    const [isLoadingPlans, setIsLoadingPlans] = useState(true);
    const [subscribers, setSubscribers] = useState<AdminSubscriberItem[]>([]);
    const [isLoadingSubscribers, setIsLoadingSubscribers] = useState(true);
    const [transactions, setTransactions] = useState<AdminSubscriptionTransaction[]>([]);
    const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);

    const [editingPlan, setEditingPlan] = useState<AdminPlanItem | null>(null);
    const [selectedSubscriber, setSelectedSubscriber] = useState<AdminSubscriberItem | null>(null);

    const loadPlans = useCallback(async () => {
        setIsLoadingPlans(true);
        try {
            const data = await subscriptionService.getAdminPlans();
            if (Array.isArray(data)) {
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
