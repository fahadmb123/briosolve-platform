import React from 'react';
import { useNavigate } from 'react-router-dom';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { useAuthStore } from '../../../auth/stores/auth.store';
import { useMySubscription, useSubscriptionPlans } from '../../hooks/useSubscription';
import { AdminNoData } from '../../../../shared/components/ui/AdminNoData/AdminNoData';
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

    const {
        data: mySub
    } = useMySubscription();

    const {
        data: availablePlans = [],
        isLoading: isLoadingPlans
    } = useSubscriptionPlans(targetRole);

    const isCurrentPlan = (planTier: string) => {
        if (!mySub) return planTier === 'FREE';
        return mySub.tier === planTier;
    };

    const formatLimitValue = (_code: string, value: string, limitValue?: number | null) => {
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
                                        <p className="user-sub-full-desc">{plan.description}</p>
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
                                                        {feat.name || feat.code}: {formatLimitValue(feat.code, feat.value)}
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
        </div>
    );
};
