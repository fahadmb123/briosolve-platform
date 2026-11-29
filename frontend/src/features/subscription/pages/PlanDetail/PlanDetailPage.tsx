import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { useAuthStore } from '../../../auth/stores/auth.store';
import { useMySubscription, useSubscriptionPlans } from '../../hooks/useSubscription';
import { AdminNoData } from '../../../../shared/components/ui/AdminNoData/AdminNoData';
import type { PlanTargetRole } from '../../types/subscription.types';
import './PlanDetailPage.css';

const TIER_IMAGES: Record<string, string> = {
    FREE: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    PLUS: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80',
    PRO: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
    PREMIUM: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80'
};

export const PlanDetailPage: React.FC = () => {
    const { planId } = useParams<{ planId: string }>();
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const targetRole: PlanTargetRole = user?.role === 'PROVIDER' ? 'PROVIDER' : 'CUSTOMER';

    const basePath = user?.role === 'PROVIDER' ? '/provider/subscription' : '/subscription';

    const {
        data: mySub,
        isLoading: isLoadingSub
    } = useMySubscription();

    const {
        data: availablePlans = [],
        isLoading: isLoadingPlans
    } = useSubscriptionPlans(targetRole);

    const plan = availablePlans.find((p) => p.id === planId || p.tier.toLowerCase() === planId?.toLowerCase());
    const isCurrent = mySub && plan && mySub.tier === plan.tier;

    const formatLimitValue = (_code: string, value: string, limitValue?: number | null) => {
        if (limitValue !== undefined && limitValue !== null) {
            if (limitValue === -1) return 'Unlimited';
            return limitValue.toLocaleString();
        }
        if (value === 'true') return 'Included';
        if (value === 'false') return 'Not Included';
        return value;
    };

    const getFeatureVal = (code: string) => {
        const feat = plan?.features.find((f) => f.code === code);
        if (!feat) return 'Not Included';
        return formatLimitValue(feat.code, feat.value);
    };

    if (isLoadingPlans || isLoadingSub) {
        return (
            <div className="plan-detail-page">
                <Skeleton width={120} height={20} borderRadius={6} style={{ marginBottom: '24px' }} />
                <Skeleton height={360} borderRadius={24} style={{ marginBottom: '36px' }} />
                <div className="plan-detail-metrics-grid">
                    {[1, 2, 3].map((idx) => (
                        <Skeleton key={idx} height={140} borderRadius={18} />
                    ))}
                </div>
            </div>
        );
    }

    if (!plan) {
        return (
            <div className="plan-detail-page">
                <button
                    type="button"
                    className="plan-detail-back-btn"
                    onClick={() => navigate(basePath)}
                >
                    <i className="fas fa-arrow-left" /> Back to Plans
                </button>
                <AdminNoData
                    title="Plan Not Found"
                    description="The membership plan you are looking for does not exist or has been archived."
                />
            </div>
        );
    }

    const heroImage = TIER_IMAGES[plan.tier] || TIER_IMAGES.FREE;

    return (
        <div className="plan-detail-page">
            <button
                type="button"
                className="plan-detail-back-btn"
                onClick={() => navigate(basePath)}
            >
                <i className="fas fa-arrow-left" /> Back to Plans
            </button>

            <div
                className="plan-detail-hero-card"
                style={{ backgroundImage: `url(${heroImage})` }}
            >
                <div className="plan-detail-hero-overlay" />
                <div className="plan-detail-hero-content">
                    <div className="plan-detail-hero-left">
                        <div className="plan-detail-tier-badge">
                            <i className="fas fa-crown" />
                            {plan.tier} Tier Membership
                        </div>
                        <h1 className="plan-detail-hero-title">{plan.name}</h1>
                        <p className="plan-detail-hero-desc">{plan.description}</p>
                    </div>

                    <div className="plan-detail-hero-right">
                        <div className="plan-detail-price-box">
                            <span className="plan-detail-price-val">
                                {plan.price === 0 ? '₹0' : `₹${plan.price.toLocaleString()}`}
                            </span>
                            <span className="plan-detail-price-period">
                                /{plan.billingPeriod.toLowerCase() === 'yearly' ? 'year' : 'month'}
                            </span>
                        </div>

                        {isCurrent ? (
                            <div className="plan-detail-current-badge-big">
                                <i className="fas fa-check-circle" />
                                Current Active Plan
                            </div>
                        ) : (
                            <button type="button" className="plan-detail-cta-btn-big">
                                <span>{plan.price === 0 ? 'Activate Plan' : `Upgrade to ${plan.name}`}</span>
                                <i className="fas fa-arrow-right" />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <h2 className="plan-detail-section-title">Smart AI & Entitlement Quota</h2>
            <p className="plan-detail-section-subtitle">
                Guaranteed high-speed AI processing limits and concurrent session memory.
            </p>

            <div className="plan-detail-metrics-grid">
                <div className="plan-detail-metric-card">
                    <div className="plan-detail-metric-icon-box">
                        <i className="fas fa-robot" />
                    </div>
                    <div>
                        <div className="plan-detail-metric-label">Monthly AI Tokens</div>
                        <div className="plan-detail-metric-value">{getFeatureVal('ai_assistant_access')}</div>
                    </div>
                    <div className="plan-detail-metric-sub">
                        Tokens allocated for smart diagnostics, task breakdowns, and automated chat responses.
                    </div>
                </div>

                <div className="plan-detail-metric-card">
                    <div className="plan-detail-metric-icon-box">
                        <i className="fas fa-comments" />
                    </div>
                    <div>
                        <div className="plan-detail-metric-label">Max Active Sessions</div>
                        <div className="plan-detail-metric-value">{getFeatureVal('ai_sessions_limit')}</div>
                    </div>
                    <div className="plan-detail-metric-sub">
                        Parallel chat threads running simultaneously with persistent context history.
                    </div>
                </div>

                <div className="plan-detail-metric-card">
                    <div className="plan-detail-metric-icon-box">
                        <i className="fas fa-brain" />
                    </div>
                    <div>
                        <div className="plan-detail-metric-label">Context Memory Retention</div>
                        <div className="plan-detail-metric-value">{getFeatureVal('ai_context_length')}</div>
                    </div>
                    <div className="plan-detail-metric-sub">
                        Previous conversation turns retained in memory for contextual responses.
                    </div>
                </div>
            </div>

            <div className="plan-detail-features-box">
                <h2 className="plan-detail-section-title" style={{ fontSize: '1.25rem', marginBottom: '6px' }}>
                    Included Features & Platform Benefits
                </h2>
                <p className="plan-detail-section-subtitle" style={{ marginBottom: '20px' }}>
                    Detailed breakdown of services and communication access unlocked with this plan.
                </p>

                <div className="plan-detail-features-grid">
                    {plan.features.map((feat) => {
                        const isIncluded = feat.value !== 'false' && feat.value !== '0' && feat.value !== '';
                        return (
                            <div key={feat.code} className="plan-detail-feat-item">
                                <div className={`plan-detail-feat-icon ${isIncluded ? '' : 'excluded'}`}>
                                    <i className={`fas ${isIncluded ? 'fa-check' : 'fa-times'}`} />
                                </div>
                                <div className="plan-detail-feat-text">
                                    <strong>{feat.name || feat.code}</strong>
                                    <span>{formatLimitValue(feat.code, feat.value)}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="plan-detail-footer-cta">
                <div className="plan-detail-footer-left">
                    <h3>Ready to upgrade to {plan.name}?</h3>
                    <p>Instant activation upon confirmation. Flexible cancellation with zero locked contracts.</p>
                </div>

                <div>
                    {isCurrent ? (
                        <div className="plan-detail-current-badge-big">
                            <i className="fas fa-check-circle" />
                            Current Active Plan
                        </div>
                    ) : (
                        <button type="button" className="plan-detail-cta-btn-big">
                            <span>{plan.price === 0 ? 'Activate Plan' : `Subscribe for ₹${plan.price}/mo`}</span>
                            <i className="fas fa-arrow-right" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
