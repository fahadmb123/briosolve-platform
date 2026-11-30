import React, { useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../../auth/stores/auth.store';
import { resetRazorpay } from '../../../payment/utils/razorpay.utils';
import './SubscriptionOutcome.css';

interface SubscriptionCancelledLocationState {
    planId?: string;
    planName?: string;
    tier?: string;
    amount?: number;
    reason?: string;
}

export const SubscriptionCancelledPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const user = useAuthStore((state: any) => state.user);

    const state = (location.state as SubscriptionCancelledLocationState) || {};

    useEffect(() => {
        resetRazorpay();
        return () => {
            resetRazorpay();
        };
    }, []);

    const basePath = user?.role === 'PROVIDER' ? '/provider/subscription' : '/subscription';
    const supportPath = user?.role === 'PROVIDER' ? '/provider/support' : '/support';

    const planId = state.planId;
    const planName = state.planName || 'Selected Plan';
    const amount = state.amount || 0;
    const reason = state.reason || 'The transaction window was closed before completion.';

    return (
        <div className="sub-outcome-page">
            <div className="sub-outcome-card">
                <div className="sub-outcome-icon-wrap is-cancelled">
                    <i className="fas fa-exclamation" />
                </div>

                <h1 className="sub-outcome-title">Payment Incomplete</h1>
                <p className="sub-outcome-subtitle">
                    Your subscription order for <strong>{planName}</strong> was not completed. No funds were debited from your bank or card.
                </p>

                <div className="sub-outcome-details-box">
                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Attempted Plan</span>
                        <span className="sub-outcome-detail-val">{planName}</span>
                    </div>

                    {amount > 0 && (
                        <div className="sub-outcome-detail-row">
                            <span className="sub-outcome-detail-label">Plan Price</span>
                            <span className="sub-outcome-detail-val">₹{amount.toLocaleString('en-IN')}</span>
                        </div>
                    )}

                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Status</span>
                        <span className="sub-outcome-detail-val" style={{ color: '#f59e0b' }}>
                            <i className="fas fa-info-circle" />
                            Not Charged / Cancelled
                        </span>
                    </div>

                    <div className="sub-outcome-detail-row">
                        <span className="sub-outcome-detail-label">Notice</span>
                        <span className="sub-outcome-detail-val" style={{ color: '#475569', fontSize: '0.875rem' }}>
                            {reason}
                        </span>
                    </div>
                </div>

                <div className="sub-outcome-actions">
                    {planId ? (
                        <button
                            type="button"
                            className="sub-outcome-btn-primary"
                            onClick={() => navigate(`${basePath}/${planId}`)}
                        >
                            <i className="fas fa-redo-alt" />
                            <span>Try Payment Again</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="sub-outcome-btn-primary"
                            onClick={() => navigate(basePath)}
                        >
                            <i className="fas fa-arrow-left" />
                            <span>View All Plans</span>
                        </button>
                    )}

                    <Link to={basePath} className="sub-outcome-btn-secondary">
                        <i className="fas fa-th-list" />
                        <span>Explore Subscription Plans</span>
                    </Link>

                    <Link to={supportPath} className="sub-outcome-btn-secondary">
                        <i className="fas fa-question-circle" />
                        <span>Need Help? Contact Support</span>
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default SubscriptionCancelledPage;
