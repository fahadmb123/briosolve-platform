import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { useAuthStore } from '../../../auth/stores/auth.store';
import {
    useMySubscription,
    useSubscriptionPlans,
    useSubscribeFree,
    useCreateSubscriptionOrder,
    useVerifySubscriptionPayment
} from '../../hooks/useSubscription';
import {
    loadRazorpayScript,
    resetRazorpay,
    type RazorpayInstance,
    type RazorpayPaymentResponse,
    type RazorpayErrorResponse
} from '../../../payment/utils/razorpay.utils';
import { AdminNoData } from '../../../../shared/components/ui/AdminNoData/AdminNoData';
import type { PlanTargetRole } from '../../types/subscription.types';
import './PlanDetailPage.css';

const TIER_IMAGES: Record<string, string> = {
    FREE: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977631/photo-1507525428034-b723cf961d3e.avif',
    PLUS: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977731/photo-1509316975850-ff9c5deb0cd9.avif',
    PRO: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977847/photo-1506744038136-46273834b3fb.avif',
    PREMIUM: 'https://res.cloudinary.com/zjhxcdmi/image/upload/v1795977862/photo-1519681393784-d120267933ba.avif'
};

export const PlanDetailPage: React.FC = () => {
    const { planId } = useParams<{ planId: string }>();
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const targetRole: PlanTargetRole = user?.role === 'PROVIDER' ? 'PROVIDER' : 'CUSTOMER';
    const basePath = user?.role === 'PROVIDER' ? '/provider/subscription' : '/subscription';

    const [isProcessing, setIsProcessing] = useState(false);

    const {
        data: mySub,
        isLoading: isLoadingSub
    } = useMySubscription();

    const {
        data: availablePlans = [],
        isLoading: isLoadingPlans
    } = useSubscriptionPlans(targetRole);

    const subscribeFreeMutation = useSubscribeFree();
    const createOrderMutation = useCreateSubscriptionOrder();
    const verifyPaymentMutation = useVerifySubscriptionPayment();

    const plan = availablePlans.find((p) => p.id === planId || p.tier.toLowerCase() === planId?.toLowerCase());
    const isCurrent = Boolean(
        mySub && plan && (
            (mySub.hasActiveSubscription && mySub.tier === plan.tier) ||
            (!mySub.hasActiveSubscription && plan.tier === 'FREE')
        )
    );

    const handleSubscribe = async () => {
        if (!plan || isCurrent || isProcessing) return;
        setIsProcessing(true);

        if (plan.price === 0) {
            try {
                const updatedSub = await subscribeFreeMutation.mutateAsync(plan.id);
                toast.success(`Successfully activated ${plan.name}!`);
                navigate(`${basePath}/success`, {
                    state: {
                        planId: plan.id,
                        planName: plan.name,
                        tier: plan.tier,
                        amount: 0,
                        billingPeriod: plan.billingPeriod,
                        isFree: true,
                        currentPeriodEnd: updatedSub?.currentPeriodEnd ?? undefined
                    }
                });
            } catch (err: unknown) {
                toast.error((err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string })?.message || 'Failed to activate plan');
            } finally {
                setIsProcessing(false);
            }
            return;
        }

        resetRazorpay();
        const isLoaded = await loadRazorpayScript(true);
        if (!isLoaded) {
            toast.error('Unable to load Razorpay payment gateway. Please check your internet connection.');
            setIsProcessing(false);
            return;
        }

        try {
            const orderData = await createOrderMutation.mutateAsync(plan.id);
            if (!orderData || !orderData.orderId) {
                toast.error('Failed to initiate payment order');
                setIsProcessing(false);
                return;
            }

            let rzp: RazorpayInstance | null = null;
            let cancelHandled = false;

            const cleanupRazorpayModal = () => {
                if (rzp && typeof rzp.close === 'function') {
                    try {
                        rzp.close();
                    } catch {}
                }
                resetRazorpay();
            };

            const handlePaymentCancellation = (customMessage?: string) => {
                if (cancelHandled) return;
                cancelHandled = true;

                cleanupRazorpayModal();
                setIsProcessing(false);

                navigate(`${basePath}/cancelled`, {
                    state: {
                        planId: plan.id,
                        planName: plan.name,
                        tier: plan.tier,
                        amount: plan.price,
                        reason: customMessage || 'Payment process was cancelled. Your account status remains unchanged.'
                    }
                });
            };

            const options = {
                key: orderData.keyId,
                amount: Math.round(orderData.amount * 100),
                currency: orderData.currency || 'INR',
                name: 'Platform Membership',
                description: `${plan.name} Tier (${plan.billingPeriod})`,
                order_id: orderData.orderId,
                retry: {
                    enabled: false
                },
                prefill: {
                    name: user?.name || '',
                    email: user?.email || '',
                    contact: user?.phone || ''
                },
                theme: {
                    color: '#2563eb'
                },
                modal: {
                    ondismiss: () => {
                        handlePaymentCancellation('Transaction window was closed before completion.');
                    }
                },
                handler: async (response: RazorpayPaymentResponse) => {
                    cleanupRazorpayModal();
                    try {
                        const verifiedSub = await verifyPaymentMutation.mutateAsync({
                            planId: plan.id,
                            razorpayOrderId: response.razorpay_order_id,
                            razorpayPaymentId: response.razorpay_payment_id,
                            razorpaySignature: response.razorpay_signature
                        });
                        toast.success(`Welcome to ${plan.name}! Membership activated successfully.`);
                        navigate(`${basePath}/success`, {
                            state: {
                                planId: plan.id,
                                planName: plan.name,
                                tier: plan.tier,
                                amount: plan.price,
                                billingPeriod: plan.billingPeriod,
                                paymentId: response.razorpay_payment_id,
                                orderId: response.razorpay_order_id,
                                isFree: false,
                                currentPeriodEnd: verifiedSub?.currentPeriodEnd ?? undefined
                            }
                        });
                    } catch (err: unknown) {
                        toast.error((err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string })?.message || 'Payment verification failed');
                    } finally {
                        setIsProcessing(false);
                    }
                }
            };

            if (!window.Razorpay) throw new Error('Razorpay SDK not available');
            rzp = new window.Razorpay(options);
            rzp.on('payment.failed', (res: RazorpayErrorResponse) => {
                handlePaymentCancellation(res?.error?.description || 'Payment failed or was declined by the bank.');
            });
            rzp.open();
        } catch (err: unknown) {
            toast.error((err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message || (err as { response?: { data?: { message?: string } }; message?: string })?.message || 'Failed to create subscription order');
            setIsProcessing(false);
        }
    };

    const formatLimitValue = (_code: string, value: string, valueType?: string) => {
        if (valueType === 'NUMERIC' || (!isNaN(Number(value)) && value.trim() !== '')) {
            const num = Number(value);
            if (num === -1) return 'Unlimited';
            return num.toLocaleString();
        }
        if (value === 'true') return 'Included';
        if (value === 'false') return 'Not Included';
        return value;
    };

    const getFeatureVal = (code: string) => {
        const feat = plan?.features.find((f) => f.code === code);
        if (!feat) return 'Not Included';
        return formatLimitValue(feat.code, feat.value, feat.valueType);
    };

    const getFeatureDeepDetails = (code: string, name: string, value: string, valueType?: string) => {
        switch (code) {
            case 'voice_video_calling':
            case 'voice_call_access':
                return {
                    title: name || 'Voice & Video Call Access',
                    description: 'Direct encrypted 1-on-1 audio calling and HD video conferencing with verified platform professionals.',
                    valueDisplay: value === 'true' ? 'Included' : 'Not Included',
                    isIncluded: value === 'true'
                };
            case 'provider_services_limit':
                return {
                    title: name || 'Max Services on Profile',
                    description: 'Maximum number of trade service offerings you can list on your public business profile.',
                    valueDisplay: value === '-1' ? 'Unlimited' : `${value} Services`,
                    isIncluded: value !== '0' && value !== 'false'
                };
            case 'verified_badge':
                return {
                    title: name || 'Verified Pro Badge',
                    description: 'Trust checkmark displayed on your profile, proposals, and quotation cards to win more jobs.',
                    valueDisplay: value === 'true' ? 'Included' : 'Not Included',
                    isIncluded: value === 'true'
                };
            case 'ai_assistant_access':
                return {
                    title: name || 'Smart AI Assistant & Diagnostic Quota',
                    description: 'High-speed generative AI tokens for automated service scoping, diagnostic breakdown, and assistance.',
                    valueDisplay: value === '-1' ? 'Unlimited' : `${Number(value || 0).toLocaleString()} Tokens / month`,
                    isIncluded: value !== '0' && value !== 'false'
                };
            case 'ai_sessions_limit':
                return {
                    title: name || 'Max Concurrent AI Sessions',
                    description: 'Number of active parallel conversational chat threads running with separate persistent state.',
                    valueDisplay: value === '-1' ? 'Unlimited' : `${value} Parallel Sessions`,
                    isIncluded: value !== '0' && value !== 'false'
                };
            case 'ai_context_length':
                return {
                    title: name || 'AI Context Memory Retention',
                    description: 'Historical conversation turns remembered per session for coherent long-running context and accurate answers.',
                    valueDisplay: `${value} Turns Memory`,
                    isIncluded: value !== '0' && value !== 'false'
                };
            default: {
                const isInc = value !== 'false' && value !== '0' && value !== '';
                let valDisp = value;
                if (valueType === 'BOOLEAN') {
                    valDisp = isInc ? 'Included' : 'Not Included';
                } else if (!isNaN(Number(value))) {
                    const num = Number(value);
                    valDisp = num === -1 ? 'Unlimited' : num.toLocaleString();
                }
                return {
                    title: name || code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
                    description: `Full access privilege and platform capability allocated for ${name || code}.`,
                    valueDisplay: valDisp,
                    isIncluded: isInc
                };
            }
        }
    };

    if (isLoadingPlans || isLoadingSub) {
        return (
            <div className="plan-detail-page">
                <div className="plan-detail-nav-bar">
                    <Skeleton width={150} height={42} borderRadius={12} />
                </div>

                <div className="plan-detail-hero-card is-skeleton">
                    <div className="plan-detail-hero-content">
                        <div className="plan-detail-hero-left">
                            <Skeleton
                                width={150}
                                height={26}
                                borderRadius={9999}
                                baseColor="rgba(255, 255, 255, 0.15)"
                                highlightColor="rgba(255, 255, 255, 0.25)"
                                style={{ marginBottom: '14px' }}
                            />
                            <Skeleton
                                width={320}
                                height={42}
                                borderRadius={8}
                                baseColor="rgba(255, 255, 255, 0.15)"
                                highlightColor="rgba(255, 255, 255, 0.25)"
                                style={{ marginBottom: '12px' }}
                            />
                            <div style={{ maxWidth: '85%' }}>
                                <Skeleton
                                    height={16}
                                    count={2}
                                    borderRadius={4}
                                    baseColor="rgba(255, 255, 255, 0.1)"
                                    highlightColor="rgba(255, 255, 255, 0.2)"
                                />
                            </div>
                        </div>
                        <div className="plan-detail-hero-right">
                            <Skeleton
                                width={160}
                                height={48}
                                borderRadius={8}
                                baseColor="rgba(255, 255, 255, 0.15)"
                                highlightColor="rgba(255, 255, 255, 0.25)"
                                style={{ marginBottom: '16px' }}
                            />
                            <Skeleton
                                width={220}
                                height={50}
                                borderRadius={14}
                                baseColor="rgba(37, 99, 235, 0.6)"
                                highlightColor="rgba(37, 99, 235, 0.85)"
                            />
                        </div>
                    </div>
                </div>

                <div className="plan-detail-section-wrap">
                    <Skeleton width={260} height={28} borderRadius={6} style={{ marginBottom: '20px' }} />
                    <div className="plan-detail-metrics-grid">
                        {[1, 2, 3].map((idx) => (
                            <div key={idx} className="plan-detail-metric-card">
                                <div className="plan-detail-metric-top">
                                    <Skeleton width={36} height={36} borderRadius={10} />
                                    <Skeleton width={140} height={16} borderRadius={4} />
                                </div>
                                <Skeleton width={120} height={34} borderRadius={6} style={{ margin: '4px 0' }} />
                                <Skeleton width="95%" height={14} count={2} borderRadius={4} />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="plan-detail-features-box">
                    <Skeleton width={320} height={28} borderRadius={6} style={{ marginBottom: '24px' }} />
                    <div className="plan-detail-features-table">
                        {[1, 2, 3, 4].map((idx) => (
                            <div key={idx} className="plan-detail-feature-row">
                                <div className="plan-detail-feature-key">
                                    <Skeleton circle width={32} height={32} style={{ flexShrink: 0, marginTop: '2px' }} />
                                    <div className="plan-detail-feature-text-block">
                                        <Skeleton width={220} height={20} borderRadius={4} style={{ marginBottom: '6px' }} />
                                        <Skeleton width="90%" height={14} borderRadius={4} />
                                    </div>
                                </div>
                                <div className="plan-detail-feature-val-wrap">
                                    <Skeleton width={110} height={32} borderRadius={9999} />
                                </div>
                            </div>
                        ))}
                    </div>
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
                    <i className="fas fa-arrow-left" />
                    <span>Back to Plans</span>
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
            <div className="plan-detail-nav-bar">
                <button
                    type="button"
                    className="plan-detail-back-btn"
                    onClick={() => navigate(basePath)}
                >
                    <i className="fas fa-arrow-left" />
                    <span>Back to Plans</span>
                </button>
            </div>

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
                        <p className="plan-detail-hero-desc">
                            {plan.price > 0
                                ? 'Subscription cannot be cancelled. No refund.'
                                : (plan.description || 'Free tier with essential platform features.')}
                        </p>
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
                            <button
                                type="button"
                                className="plan-detail-cta-btn-big"
                                onClick={handleSubscribe}
                                disabled={isProcessing}
                            >
                                <span>
                                    {isProcessing
                                        ? 'Processing...'
                                        : plan.price === 0
                                        ? 'Activate Plan'
                                        : `Upgrade to ${plan.name}`}
                                </span>
                                <i className={isProcessing ? 'fas fa-spinner fa-spin' : 'fas fa-arrow-right'} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="plan-detail-section-wrap">
                <h2 className="plan-detail-section-title">Smart AI & Entitlement Quota</h2>

                <div className="plan-detail-metrics-grid">
                    <div className="plan-detail-metric-card">
                        <div className="plan-detail-metric-top">
                            <div className="plan-detail-metric-icon-box">
                                <i className="fas fa-robot" />
                            </div>
                            <span className="plan-detail-metric-label">Monthly AI Tokens</span>
                        </div>
                        <div className="plan-detail-metric-value">{getFeatureVal('ai_assistant_access')}</div>
                        <div className="plan-detail-metric-sub">
                            High-speed token quota for diagnostics, scoping, and automated smart assistant.
                        </div>
                    </div>

                    <div className="plan-detail-metric-card">
                        <div className="plan-detail-metric-top">
                            <div className="plan-detail-metric-icon-box">
                                <i className="fas fa-comments" />
                            </div>
                            <span className="plan-detail-metric-label">Max Active Sessions</span>
                        </div>
                        <div className="plan-detail-metric-value">{getFeatureVal('ai_sessions_limit')}</div>
                        <div className="plan-detail-metric-sub">
                            Concurrent parallel chat threads running simultaneously with full context.
                        </div>
                    </div>

                    <div className="plan-detail-metric-card">
                        <div className="plan-detail-metric-top">
                            <div className="plan-detail-metric-icon-box">
                                <i className="fas fa-brain" />
                            </div>
                            <span className="plan-detail-metric-label">Context Memory Retention</span>
                        </div>
                        <div className="plan-detail-metric-value">{getFeatureVal('ai_context_length')}</div>
                        <div className="plan-detail-metric-sub">
                            Previous conversation turns remembered for coherent multi-turn context.
                        </div>
                    </div>
                </div>
            </div>

            <div className="plan-detail-features-box">
                <h2 className="plan-detail-section-title" style={{ marginBottom: '24px' }}>
                    Included Features & Platform Benefits
                </h2>

                <div className="plan-detail-features-table">
                    {plan.features.map((feat) => {
                        const details = getFeatureDeepDetails(feat.code, feat.name, feat.value, feat.valueType);

                        return (
                            <div key={feat.code} className="plan-detail-feature-row">
                                <div className="plan-detail-feature-key">
                                    <div className={`plan-detail-feature-status-icon ${details.isIncluded ? 'is-included' : 'is-excluded'}`}>
                                        <i className={`fas ${details.isIncluded ? 'fa-check' : 'fa-times'}`} />
                                    </div>
                                    <div className="plan-detail-feature-text-block">
                                        <h4 className="plan-detail-feature-title">{details.title}</h4>
                                        <p className="plan-detail-feature-desc">{details.description}</p>
                                    </div>
                                </div>

                                <div className="plan-detail-feature-val-wrap">
                                    <span className={`plan-detail-feature-val-badge ${details.isIncluded ? 'is-included' : 'is-excluded'}`}>
                                        {details.valueDisplay}
                                    </span>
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

                <div className="plan-detail-footer-right">
                    {isCurrent ? (
                        <div className="plan-detail-current-badge-big">
                            <i className="fas fa-check-circle" />
                            Current Active Plan
                        </div>
                    ) : (
                        <button
                            type="button"
                            className="plan-detail-cta-btn-big"
                            onClick={handleSubscribe}
                            disabled={isProcessing}
                        >
                            <span>
                                {isProcessing
                                    ? 'Processing...'
                                    : plan.price === 0
                                    ? 'Activate Plan'
                                    : `Subscribe for ₹${plan.price}/mo`}
                            </span>
                            <i className={isProcessing ? 'fas fa-spinner fa-spin' : 'fas fa-arrow-right'} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
