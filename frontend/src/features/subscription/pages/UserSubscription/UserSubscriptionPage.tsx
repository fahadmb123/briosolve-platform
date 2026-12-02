import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { useAuthStore } from '../../../auth/stores/auth.store';
import {
    useMySubscription,
    useSubscriptionPlans,
    useMyInvoices
} from '../../hooks/useSubscription';
import { AdminNoData } from '../../../../shared/components/ui/AdminNoData/AdminNoData';
import {
    SubscriptionInvoiceModal,
    type SubscriptionInvoiceData
} from '../../components/SubscriptionInvoiceModal';
import type { PlanTargetRole } from '../../types/subscription.types';
import './UserSubscriptionPage.css';

const TIER_IMAGES: Record<string, string> = {
    FREE: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977631/photo-1507525428034-b723cf961d3e.avif',
    PLUS: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977731/photo-1509316975850-ff9c5deb0cd9.avif',
    PRO: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977847/photo-1506744038136-46273834b3fb.avif',
    PREMIUM: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977862/photo-1519681393784-d120267933ba.avif'
};

export const UserSubscriptionPage: React.FC = () => {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const targetRole: PlanTargetRole = user?.role === 'PROVIDER' ? 'PROVIDER' : 'CUSTOMER';
    const basePath = user?.role === 'PROVIDER' ? '/provider/subscription' : '/subscription';

    const { data: mySub } = useMySubscription();
    const { data: availablePlans = [], isLoading: isLoadingPlans } = useSubscriptionPlans(targetRole);
    const { data: invoices = [], isLoading: isLoadingInvoices } = useMyInvoices();

    const [selectedInvoice, setSelectedInvoice] = useState<SubscriptionInvoiceData | null>(null);
    const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

    const isCurrentPlan = (planTier: string) => {
        if (!mySub || !mySub.hasActiveSubscription) return planTier === 'FREE';
        return mySub.tier === planTier;
    };

    const formatLimitValue = (code: string, value: string, limitValue?: number | null) => {
        if (code === 'provider_services_limit') {
            if (value === '-1' || limitValue === -1) return 'Unlimited';
            return `${limitValue ?? value} Services`;
        }
        if (code === 'ai_assistant_access') {
            if (value === '-1' || limitValue === -1) return 'Unlimited Tokens';
            if (value === '0' || limitValue === 0) return 'Not Included';
            return `${Number(limitValue ?? value).toLocaleString()} Tokens`;
        }
        if (code === 'ai_sessions_limit') {
            if (value === '-1' || limitValue === -1) return 'Unlimited';
            if (value === '0' || limitValue === 0) return 'Not Included';
            return `${limitValue ?? value} Sessions`;
        }
        if (limitValue !== undefined && limitValue !== null) {
            if (limitValue === -1) return 'Unlimited';
            return limitValue.toLocaleString();
        }
        if (value === 'true') return 'Included';
        if (value === 'false') return 'Not Included';
        return value;
    };

    const getPlanDisplayName = (tier: string) => {
        switch (tier) {
            case 'FREE':
                return 'Free plan';
            case 'PLUS':
                return 'Essential plan';
            case 'PRO':
                return 'Pro plan';
            case 'PREMIUM':
                return 'Premium plan';
            default:
                return `${tier} plan`;
        }
    };

    const handleViewInvoice = (inv: { id: string; planName: string; tier?: string; amount: number; currency?: string; billingPeriod?: string; createdAt?: string; paymentId?: string; orderId?: string; paymentMethod?: string; gatewayPaymentId?: string; gatewayOrderId?: string; userName?: string; userEmail?: string; role?: string }) => {
        setSelectedInvoice({
            id: inv.id,
            planName: inv.planName,
            tier: inv.planName?.split(' ')[0]?.toUpperCase() || 'PRO',
            amount: inv.amount,
            currency: inv.currency || 'INR',
            billingPeriod: 'Monthly',
            createdAt: inv.createdAt,
            paymentId: inv.gatewayPaymentId,
            orderId: inv.gatewayOrderId,
            paymentMethod: inv.paymentMethod || 'RAZORPAY',
            userName: inv.userName || user?.name || 'Customer',
            userEmail: inv.userEmail || user?.email || '',
            userRole: inv.role || user?.role || 'CUSTOMER'
        });
        setIsInvoiceOpen(true);
    };

    const currentPeriodEndDate = mySub?.currentPeriodEnd
        ? new Date(mySub.currentPeriodEnd).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
          })
        : null;

    return (
        <div className="user-sub-page">
            <div className="user-sub-header">
                <h1 className="user-sub-title">Subscription Plans</h1>
            </div>

            {isLoadingPlans ? (
                <div className="user-sub-cards-gallery">
                    {[1, 2, 3].map((idx) => {
                        const isElevated = idx === 2;
                        return (
                            <div
                                key={idx}
                                className={`user-sub-full-card is-skeleton ${isElevated ? 'is-elevated' : 'is-side'}`}
                            >
                                <div className="user-sub-full-card-content">
                                    <div className="user-sub-full-top">
                                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                                            <Skeleton
                                                width={90}
                                                height={24}
                                                borderRadius={9999}
                                                baseColor="rgba(255, 255, 255, 0.12)"
                                                highlightColor="rgba(255, 255, 255, 0.24)"
                                            />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
                                            <Skeleton
                                                width={200}
                                                height={36}
                                                borderRadius={8}
                                                baseColor="rgba(255, 255, 255, 0.12)"
                                                highlightColor="rgba(255, 255, 255, 0.24)"
                                            />
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
                                            <Skeleton
                                                width={140}
                                                height={42}
                                                borderRadius={8}
                                                baseColor="rgba(255, 255, 255, 0.12)"
                                                highlightColor="rgba(255, 255, 255, 0.24)"
                                            />
                                        </div>
                                        <div style={{ maxWidth: '85%', margin: '0 auto 24px auto' }}>
                                            <Skeleton
                                                height={14}
                                                count={2}
                                                borderRadius={4}
                                                baseColor="rgba(255, 255, 255, 0.1)"
                                                highlightColor="rgba(255, 255, 255, 0.2)"
                                            />
                                        </div>
                                    </div>

                                    <div className="user-sub-full-features">
                                        {[1, 2, 3, 4, 5].map((fIdx) => (
                                            <div key={fIdx} className="user-sub-full-feature-item">
                                                <Skeleton
                                                    circle
                                                    width={20}
                                                    height={20}
                                                    baseColor="rgba(255, 255, 255, 0.12)"
                                                    highlightColor="rgba(255, 255, 255, 0.24)"
                                                    style={{ flexShrink: 0 }}
                                                />
                                                <Skeleton
                                                    width="78%"
                                                    height={16}
                                                    borderRadius={4}
                                                    baseColor="rgba(255, 255, 255, 0.1)"
                                                    highlightColor="rgba(255, 255, 255, 0.2)"
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    <div className="user-sub-full-bottom">
                                        <Skeleton
                                            width={160}
                                            height={46}
                                            borderRadius={9999}
                                            baseColor="rgba(37, 99, 235, 0.55)"
                                            highlightColor="rgba(37, 99, 235, 0.85)"
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : availablePlans.length === 0 ? (
                <AdminNoData
                    title="No Plans Found"
                    description="No membership tiers are currently active for your account role."
                />
            ) : (
                <div className="user-sub-cards-gallery">
                    {availablePlans.map((plan, index) => {
                        const isCurrent = isCurrentPlan(plan.tier);
                        const heroImage = TIER_IMAGES[plan.tier] || TIER_IMAGES.FREE;
                        const isElevated =
                            availablePlans.length === 3
                                ? index === 1
                                : availablePlans.length > 1
                                ? index === Math.floor(availablePlans.length / 2)
                                : false;

                        return (
                            <div
                                key={plan.id}
                                className={`user-sub-full-card ${isElevated ? 'is-elevated' : 'is-side'}`}
                                style={{ backgroundImage: `url(${heroImage})` }}
                            >
                                <div className="user-sub-full-card-overlay" />
                                <div className="user-sub-full-card-content">
                                    <div className="user-sub-full-top">
                                        <span className="user-sub-full-tier-badge">
                                            <i className="fas fa-crown" />
                                            {plan.tier}
                                        </span>
                                        <h3 className="user-sub-full-title">
                                            {getPlanDisplayName(plan.tier)}
                                        </h3>
                                        <div className="user-sub-full-price-row">
                                            <span className="user-sub-full-price-num">
                                                {plan.price === 0 ? 'Free' : `₹${plan.price.toLocaleString()}`}
                                            </span>
                                            <span className="user-sub-full-price-period">
                                                /{plan.billingPeriod.toLowerCase() === 'yearly' ? 'year' : 'month'}
                                            </span>
                                        </div>
                                        <p className="user-sub-full-desc">
                                            {plan.price > 0
                                                ? 'Subscription cannot be cancelled. No refund.'
                                                : (plan.description || 'Free tier with essential platform features.')}
                                        </p>
                                    </div>

                                    <div className="user-sub-full-features">
                                        {plan.features.slice(0, 5).map((feat) => {
                                            const isIncluded = feat.value !== 'false' && feat.value !== '0' && feat.value !== '';
                                            return (
                                                <div key={feat.code} className="user-sub-full-feature-item">
                                                    <span className={`user-sub-full-check-icon ${isIncluded ? '' : 'excluded'}`}>
                                                        <i className={`fas ${isIncluded ? 'fa-check' : 'fa-times'}`} />
                                                    </span>
                                                    <span>
                                                        {feat.name || feat.code}: {formatLimitValue(feat.code, feat.value, feat.limitValue)}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="user-sub-full-bottom">
                                        <button
                                            type="button"
                                            className={`user-sub-pill-btn ${isCurrent ? 'is-current' : ''}`}
                                            onClick={() => navigate(`${basePath}/${plan.id}`)}
                                        >
                                            <span className="user-sub-pill-btn-text">
                                                {isCurrent ? 'Current Plan' : 'View'}
                                            </span>
                                            <span className="user-sub-pill-btn-circle">
                                                <i className="fas fa-arrow-right" />
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="user-sub-billing-section">
                <div className="user-sub-billing-header">
                    <div>
                        <h2 className="user-sub-billing-title">
                            <i className="fas fa-file-invoice-dollar" />
                            Billing & Invoices
                        </h2>
                        <p className="user-sub-billing-subtitle">
                            View active membership details and download official tax invoices.
                        </p>
                    </div>
                </div>

                <div className="user-sub-active-card">
                    <div className="user-sub-active-left">
                        <span className="user-sub-active-tier-badge">
                            <i className="fas fa-shield-alt" />
                            {mySub?.hasActiveSubscription && mySub?.tier !== 'FREE' ? `${mySub.tier} PLAN` : 'FREE PLAN'}
                        </span>
                        <h4 className="user-sub-active-name">
                            {mySub?.hasActiveSubscription && mySub?.tier !== 'FREE'
                                ? mySub.planName
                                : mySub?.status === 'EXPIRED'
                                ? 'Free Plan (Previous Plan Expired)'
                                : (mySub?.planName || 'Free Starter Membership')}
                        </h4>
                        <div className="user-sub-active-meta">
                            <span>
                                <i className="fas fa-wallet" />
                                {mySub && mySub.hasActiveSubscription && mySub.price > 0 ? `₹${mySub.price} / ${mySub.billingPeriod.toLowerCase()}` : 'Free of Charge'}
                            </span>
                            {currentPeriodEndDate && (
                                <span>
                                    <i className="far fa-calendar-alt" />
                                    {mySub?.hasActiveSubscription ? `Valid until ${currentPeriodEndDate}` : `Expired on ${currentPeriodEndDate}`}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="user-sub-active-right">
                        {mySub?.hasActiveSubscription && mySub.tier !== 'FREE' ? (
                            <span className="user-sub-status-chip is-active">
                                <i className="fas fa-check-circle" />
                                Active Membership
                            </span>
                        ) : mySub?.status === 'EXPIRED' ? (
                            <span className="user-sub-status-chip is-expired">
                                <i className="fas fa-exclamation-circle" />
                                Plan Expired
                            </span>
                        ) : (
                            <span className="user-sub-status-chip is-active">
                                <i className="fas fa-check-circle" />
                                Free Plan
                            </span>
                        )}
                    </div>
                </div>

                <div className="user-sub-invoices-container">
                    <h3 className="user-sub-invoices-heading">
                        <i className="fas fa-receipt" />
                        Tax Invoices
                    </h3>

                    {isLoadingInvoices ? (
                        <div className="user-sub-invoices-skeleton">
                            <Skeleton height={48} count={3} borderRadius={8} />
                        </div>
                    ) : invoices.length === 0 ? (
                        <div className="user-sub-invoices-empty">
                            <i className="fas fa-receipt user-sub-invoices-empty-icon" />
                            <h4>No Invoices Yet</h4>
                            <p>Official GST tax invoices will be generated here upon your subscription payments.</p>
                        </div>
                    ) : (
                        <div className="user-sub-invoices-table-wrap">
                            <table className="user-sub-invoices-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Invoice #</th>
                                        <th>Plan</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {invoices.map((inv) => {
                                        const dateStr = inv.createdAt
                                            ? new Date(inv.createdAt).toLocaleDateString('en-IN', {
                                                  day: 'numeric',
                                                  month: 'short',
                                                  year: 'numeric'
                                              })
                                            : '—';
                                        const docId = `INV-SUB-${inv.id.slice(0, 8).toUpperCase()}`;

                                        return (
                                            <tr key={inv.id}>
                                                <td>{dateStr}</td>
                                                <td className="user-sub-invoices-doc-id">{docId}</td>
                                                <td>
                                                    <strong>{inv.planName}</strong>
                                                </td>
                                                <td className="user-sub-invoices-amount">
                                                    ₹{inv.amount.toLocaleString()}
                                                </td>
                                                <td>
                                                    <span className="user-sub-inv-status-paid">
                                                        <i className="fas fa-check" />
                                                        {inv.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="user-sub-view-invoice-btn"
                                                        onClick={() => handleViewInvoice(inv)}
                                                    >
                                                        <i className="fas fa-file-invoice-dollar" />
                                                        View Invoice
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            <SubscriptionInvoiceModal
                isOpen={isInvoiceOpen}
                onClose={() => setIsInvoiceOpen(false)}
                invoice={selectedInvoice}
            />
        </div>
    );
};
