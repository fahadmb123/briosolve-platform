import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../auth/stores/auth.store';
import { useSubscriptionPlans } from '../../hooks/useSubscription';
import type { PlanTargetRole } from '../../types/subscription.types';
import '../../pages/UserSubscription/UserSubscriptionPage.css';

const TIER_IMAGES: Record<string, string> = {
    FREE: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977631/photo-1507525428034-b723cf961d3e.avif',
    PLUS: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977731/photo-1509316975850-ff9c5deb0cd9.avif',
    PRO: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977847/photo-1506744038136-46273834b3fb.avif',
    PREMIUM: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977862/photo-1519681393784-d120267933ba.avif'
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

export const HomeSubscriptionSection: React.FC = () => {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const targetRole: PlanTargetRole = user?.role === 'PROVIDER' ? 'PROVIDER' : 'CUSTOMER';
    const basePath = user?.role === 'PROVIDER' ? '/provider/subscription' : '/subscription';

    const { data: availablePlans = [] } = useSubscriptionPlans(targetRole);

    if (availablePlans.length === 0) {
        return null;
    }

    return (
        <section
            id="pricing"
            style={{
                padding: '4.5rem 1.25rem',
                background: '#f8fafc'
            }}
        >
            <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
                <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                    <h2
                        style={{
                            fontSize: 'clamp(1.65rem, 3vw, 2.25rem)',
                            fontWeight: 700,
                            color: '#0f172a',
                            margin: '0 0 0.5rem'
                        }}
                    >
                        Simple, Transparent Plans
                    </h2>
                    <p
                        style={{
                            fontSize: '0.95rem',
                            color: '#64748b',
                            margin: 0
                        }}
                    >
                        Start free or upgrade anytime to unlock more features.
                    </p>
                </div>

                <div className="user-sub-cards-gallery">
                    {availablePlans.map((plan, index) => {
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
                                                : plan.description || 'Free tier with essential platform features.'}
                                        </p>
                                    </div>

                                    <div className="user-sub-full-features">
                                        {plan.features.slice(0, 5).map((feat) => {
                                            const isIncluded =
                                                feat.value !== 'false' &&
                                                feat.value !== '0' &&
                                                feat.value !== '';
                                            return (
                                                <div key={feat.code} className="user-sub-full-feature-item">
                                                    <span
                                                        className={`user-sub-full-check-icon ${
                                                            isIncluded ? '' : 'excluded'
                                                        }`}
                                                    >
                                                        <i
                                                            className={`fas ${
                                                                isIncluded ? 'fa-check' : 'fa-times'
                                                            }`}
                                                        />
                                                    </span>
                                                    <span>
                                                        {feat.name || feat.code}:{' '}
                                                        {formatLimitValue(
                                                            feat.code,
                                                            feat.value,
                                                            feat.limitValue
                                                        )}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="user-sub-full-bottom">
                                        <button
                                            type="button"
                                            className="user-sub-full-cta"
                                            onClick={() => navigate(user ? `${basePath}/${plan.id}` : '/login')}
                                        >
                                            {plan.price === 0 ? 'Get Started Free' : 'Choose Plan'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
