import React, { useState } from 'react';
import { AdminNoData } from '../../../shared/components/ui/AdminNoData';
import type { AdminPlanItem, PlanTargetRole } from '../types/subscription.types';

interface AdminSubscriptionPlansProps {
    plans: AdminPlanItem[];
    onEditPlan: (plan: AdminPlanItem) => void;
}

export const AdminSubscriptionPlans: React.FC<AdminSubscriptionPlansProps> = ({
    plans,
    onEditPlan
}) => {
    const [selectedRole, setSelectedRole] = useState<PlanTargetRole>('CUSTOMER');

    const customerPlansCount = plans.filter((p) => p.targetRole === 'CUSTOMER').length;
    const providerPlansCount = plans.filter((p) => p.targetRole === 'PROVIDER').length;
    const filteredPlans = plans.filter((p) => p.targetRole === selectedRole);

    return (
        <div>
            <div className="admin-sub-matrix-bar">
                <div className="admin-sub-matrix-info">
                    <h2 className="admin-sub-matrix-title">Subscription Tier Matrix</h2>
                    <p className="admin-sub-matrix-subtitle">
                        Configure pricing, billing intervals, feature entitlements, and quota gates for {selectedRole.toLowerCase()}s.
                    </p>
                </div>
                <div className="admin-sub-role-switcher">
                    <button
                        type="button"
                        className={`admin-sub-role-btn ${selectedRole === 'CUSTOMER' ? 'active' : ''}`}
                        onClick={() => setSelectedRole('CUSTOMER')}
                    >
                        <i className="fas fa-user"></i> Customer Plans ({customerPlansCount})
                    </button>
                    <button
                        type="button"
                        className={`admin-sub-role-btn ${selectedRole === 'PROVIDER' ? 'active' : ''}`}
                        onClick={() => setSelectedRole('PROVIDER')}
                    >
                        <i className="fas fa-user-tie"></i> Provider Plans ({providerPlansCount})
                    </button>
                </div>
            </div>

            {filteredPlans.length === 0 ? (
                <div className="admin-table-card" style={{ position: 'relative', overflow: 'hidden' }}>
                    <AdminNoData
                        title={`No ${selectedRole === 'CUSTOMER' ? 'Customer' : 'Provider'} Plans Found`}
                        description={`There are currently no subscription tiers configured for ${selectedRole.toLowerCase()}s.`}
                    />
                </div>
            ) : (
                <div className="admin-sub-cards-grid">
                {filteredPlans.map((plan) => {
                    const isPremium = plan.tier === 'PREMIUM';

                    return (
                        <div
                            key={plan.id}
                            className={`admin-sub-card ${isPremium ? 'premium' : ''}`}
                        >
                            {isPremium && (
                                <div className="admin-sub-ribbon">
                                    Flagship Tier
                                </div>
                            )}

                            <div className="admin-sub-card-header">
                                <div className="admin-sub-card-badges">
                                    <span
                                        className={`badge text-xs font-bold ${
                                            plan.tier === 'FREE'
                                                ? 'badge-neutral'
                                                : plan.tier === 'PLUS' || plan.tier === 'PRO'
                                                ? 'badge-pending'
                                                : 'badge-verified'
                                        }`}
                                    >
                                        {plan.tier}
                                    </span>
                                    <span
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            fontSize: '0.75rem',
                                            fontWeight: 600,
                                            color: plan.isActive ? '#10B981' : '#EF4444'
                                        }}
                                    >
                                        <span
                                            style={{
                                                width: '8px',
                                                height: '8px',
                                                borderRadius: '50%',
                                                backgroundColor: plan.isActive ? '#10B981' : '#EF4444'
                                            }}
                                        ></span>
                                        {plan.isActive ? 'Active' : 'Archived'}
                                    </span>
                                </div>

                                <h3 className="admin-sub-card-name">{plan.name}</h3>
                                <p className="admin-sub-card-desc">{plan.description}</p>

                                <div className="admin-sub-card-price-row">
                                    <span className="admin-sub-card-price">
                                        ₹{plan.price.toLocaleString()}
                                    </span>
                                    <span className="admin-sub-card-period">
                                        / {plan.billingPeriod.toLowerCase()}
                                    </span>
                                </div>
                            </div>

                            <div className="admin-sub-card-body">
                                <div>
                                    <div className="admin-sub-card-features-title">
                                        Included Entitlements
                                    </div>
                                    <ul className="admin-sub-features-list">
                                        {plan.features.map((feat) => {
                                            const isEnabled =
                                                feat.valueType === 'BOOLEAN'
                                                    ? feat.value === 'true'
                                                    : feat.value !== '0';

                                            return (
                                                <li
                                                    key={feat.code}
                                                    className={`admin-sub-feature-item ${isEnabled ? 'enabled' : 'disabled'}`}
                                                >
                                                    <i
                                                        className={
                                                            isEnabled
                                                                ? 'fas fa-check-circle'
                                                                : 'fas fa-times-circle'
                                                        }
                                                    ></i>
                                                    <div style={{ flex: 1 }}>
                                                        <span style={{ fontWeight: 600 }}>{feat.name}</span>
                                                        {feat.valueType === 'NUMERIC' && (
                                                            <span className="admin-sub-feature-limit">
                                                                {feat.value === '-1' ? 'Unlimited' : feat.value}
                                                            </span>
                                                        )}
                                                        {feat.valueType === 'TEXT' && (
                                                            <span className="admin-sub-feature-limit">
                                                                {feat.value}
                                                            </span>
                                                        )}
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-secondary admin-sub-card-action"
                                    style={{ fontSize: '0.8125rem', padding: '0.65rem 1rem', width: '100%' }}
                                    onClick={() => onEditPlan(plan)}
                                >
                                    <i className="fas fa-sliders-h" style={{ marginRight: '6px' }}></i> Edit Plan & Limits
                                </button>
                            </div>
                        </div>
                    );
                })}
                </div>
            )}
        </div>
    );
};
