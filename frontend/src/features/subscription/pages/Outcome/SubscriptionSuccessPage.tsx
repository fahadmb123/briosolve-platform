import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../../auth/stores/auth.store';
import { useMySubscription } from '../../hooks/useSubscription';
import { SubscriptionInvoiceModal } from '../../components/SubscriptionInvoiceModal';
import './SubscriptionOutcome.css';

interface SubscriptionSuccessLocationState {
    planId?: string;
    planName?: string;
    tier?: string;
    amount?: number;
    billingPeriod?: string;
    paymentId?: string;
    orderId?: string;
    isFree?: boolean;
    currentPeriodEnd?: string;
}

export const SubscriptionSuccessPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const user = useAuthStore((state: any) => state.user);
    const { data: mySub } = useMySubscription();

    const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

    const state = (location.state as SubscriptionSuccessLocationState) || {};

    const basePath = user?.role === 'PROVIDER' ? '/provider/subscription' : '/subscription';
    const dashboardPath = user?.role === 'PROVIDER' ? '/provider/dashboard' : '/dashboard';
    const aiPath = user?.role === 'PROVIDER' ? '/provider/ai-chat' : '/ai-chat';

    const planName = state.planName || mySub?.planName || 'Premium Plan';
    const tier = state.tier || mySub?.tier || 'PREMIUM';
    const amount = state.amount !== undefined ? state.amount : (mySub?.price ?? 0);
    const billingPeriod = state.billingPeriod || mySub?.billingPeriod || 'MONTHLY';
    const paymentId = state.paymentId || 'Instant Verification';
    const orderId = state.orderId;
    const isFree = state.isFree || amount === 0;

    const formattedEndDate = () => {
        if (state.currentPeriodEnd) {
            return new Date(state.currentPeriodEnd).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        }
        if (mySub?.currentPeriodEnd) {
            return new Date(mySub.currentPeriodEnd).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });
        }
        const fallback = new Date();
        fallback.setDate(fallback.getDate() + 30);
        return fallback.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const invoiceData = {
        id: paymentId !== 'Instant Verification' ? paymentId : `free_${Date.now()}`,
        planName,
        tier,
        amount,
        currency: 'INR',
        billingPeriod,
        paymentId: paymentId !== 'Instant Verification' ? paymentId : undefined,
        orderId,
        paymentMethod: isFree ? 'Free Plan Activation' : 'Razorpay Gateway',
        userName: user?.name,
        userEmail: user?.email,
        userRole: user?.role
    };

    return (
        <div className="sub-outcome-page">
            <div className="sub-outcome-card">
                <div className="sub-outcome-icon-wrap is-success">
                    <i className="fas fa-check" />
                </div>

                <h1 className="sub-outcome-title">Subscription Activated!</h1>
                <p className="sub-outcome-subtitle">
                    Welcome to <strong>{planName}</strong>. Your membership entitlements and platform privileges have been updated and are active immediately.
                </p>

                <div className="sub-outcome-details-box">
                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Membership Tier</span>
                        <span className="sub-outcome-detail-val">
                            <span className="sub-outcome-tier-chip">
                                <i className="fas fa-crown" />
                                {tier}
                            </span>
                        </span>
                    </div>

                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Plan Name</span>
                        <span className="sub-outcome-detail-val">{planName}</span>
                    </div>

                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Amount Paid</span>
                        <span className="sub-outcome-detail-val highlight">
                            {isFree ? 'Free (₹0)' : `₹${amount.toLocaleString('en-IN')}`}
                        </span>
                    </div>

                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Billing Frequency</span>
                        <span className="sub-outcome-detail-val" style={{ textTransform: 'capitalize' }}>
                            {billingPeriod.toLowerCase()}
                        </span>
                    </div>

                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Valid Until</span>
                        <span className="sub-outcome-detail-val">{formattedEndDate()}</span>
                    </div>

                    {paymentId && (
                        <div className="sub-outcome-detail-row">
                            <span className="sub-outcome-detail-label">Payment ID</span>
                            <span className="sub-outcome-detail-val mono">{paymentId}</span>
                        </div>
                    )}

                    {orderId && (
                        <div className="sub-outcome-detail-row">
                            <span className="sub-outcome-detail-label">Order ID</span>
                            <span className="sub-outcome-detail-val mono">{orderId}</span>
                        </div>
                    )}

                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Status</span>
                        <span className="sub-outcome-detail-val" style={{ color: '#10b981' }}>
                            <i className="fas fa-check-circle" />
                            Active & Verified
                        </span>
                    </div>
                </div>

                <div className="sub-outcome-actions">
                    <button
                        type="button"
                        className="sub-outcome-btn-primary"
                        onClick={() => setIsInvoiceOpen(true)}
                    >
                        <i className="fas fa-file-invoice-dollar" />
                        <span>View & Print Tax Invoice</span>
                    </button>

                    <button
                        type="button"
                        className="sub-outcome-btn-secondary"
                        onClick={() => navigate(dashboardPath)}
                    >
                        <i className="fas fa-th-large" />
                        <span>Go to Dashboard</span>
                    </button>

                    <Link to={aiPath} className="sub-outcome-btn-secondary">
                        <i className="fas fa-robot" />
                        <span>Try Smart AI Assistant</span>
                    </Link>

                    <Link to={basePath} className="sub-outcome-btn-secondary">
                        <i className="fas fa-arrow-left" />
                        <span>Back to Subscription Hub</span>
                    </Link>
                </div>
            </div>

            <SubscriptionInvoiceModal
                isOpen={isInvoiceOpen}
                onClose={() => setIsInvoiceOpen(false)}
                invoice={invoiceData}
            />
        </div>
    );
};

export default SubscriptionSuccessPage;
