import React, { useState } from 'react';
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

    const filteredPlans = plans.filter((p) => p.targetRole === selectedRole);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 rounded-xl border border-border bg-surface-elevated">
                <div>
                    <h2 className="text-base font-bold text-text mb-0.5">Subscription Tier Matrix</h2>
                    <p className="text-xs text-text-secondary mb-0">
                        Configure pricing, billing intervals, feature entitlements, and quota gates for {selectedRole.toLowerCase()}s.
                    </p>
                </div>
                <div className="inline-flex rounded-lg p-1 bg-surface border border-border">
                    <button
                        type="button"
                        className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${
                            selectedRole === 'CUSTOMER'
                                ? 'bg-primary text-primary-content shadow-sm'
                                : 'text-text-secondary hover:text-text'
                        }`}
                        onClick={() => setSelectedRole('CUSTOMER')}
                    >
                        <i className="fas fa-user mr-1.5"></i> Customer Plans (3)
                    </button>
                    <button
                        type="button"
                        className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${
                            selectedRole === 'PROVIDER'
                                ? 'bg-primary text-primary-content shadow-sm'
                                : 'text-text-secondary hover:text-text'
                        }`}
                        onClick={() => setSelectedRole('PROVIDER')}
                    >
                        <i className="fas fa-user-tie mr-1.5"></i> Provider Plans (3)
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {filteredPlans.map((plan) => {
                    const isPremium = plan.tier === 'PREMIUM';

                    return (
                        <div
                            key={plan.id}
                            className={`flex flex-col rounded-2xl border transition-all duration-200 bg-surface relative overflow-hidden ${
                                isPremium
                                    ? 'border-primary/50 shadow-lg shadow-primary/5'
                                    : 'border-border hover:border-border-light'
                            }`}
                        >
                            {isPremium && (
                                <div className="absolute top-0 right-0 bg-primary text-primary-content text-[10px] font-bold uppercase tracking-wider py-1 px-3 rounded-bl-lg">
                                    Flagship Tier
                                </div>
                            )}

                            <div className="p-6 border-b border-border">
                                <div className="flex items-center justify-between mb-3">
                                    <span
                                        className={`badge text-xs font-bold uppercase tracking-wider ${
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
                                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                                            plan.isActive ? 'text-emerald-500' : 'text-rose-500'
                                        }`}
                                    >
                                        <span
                                            className={`w-2 h-2 rounded-full ${
                                                plan.isActive ? 'bg-emerald-500' : 'bg-rose-500'
                                            }`}
                                        ></span>
                                        {plan.isActive ? 'Active' : 'Archived'}
                                    </span>
                                </div>

                                <h3 className="text-xl font-extrabold text-text mb-1">{plan.name}</h3>
                                <p className="text-xs text-text-secondary min-h-[32px] mb-4">
                                    {plan.description}
                                </p>

                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-black text-text">
                                        ₹{plan.price.toLocaleString()}
                                    </span>
                                    <span className="text-xs text-text-muted">
                                        / {plan.billingPeriod.toLowerCase()}
                                    </span>
                                </div>
                            </div>

                            <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                                <div>
                                    <span className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-3">
                                        Included Entitlements
                                    </span>
                                    <ul className="space-y-2.5">
                                        {plan.features.map((feat) => {
                                            const isEnabled =
                                                feat.valueType === 'BOOLEAN'
                                                    ? feat.value === 'true'
                                                    : feat.value !== '0';

                                            return (
                                                <li
                                                    key={feat.code}
                                                    className={`flex items-start gap-2.5 text-xs ${
                                                        isEnabled ? 'text-text' : 'text-text-muted opacity-60'
                                                    }`}
                                                >
                                                    <i
                                                        className={`mt-0.5 text-xs ${
                                                            isEnabled
                                                                ? 'fas fa-check-circle text-primary'
                                                                : 'fas fa-times-circle text-text-muted'
                                                        }`}
                                                    ></i>
                                                    <div className="flex-1">
                                                        <span className="font-medium">{feat.name}</span>
                                                        {feat.valueType === 'NUMERIC' && (
                                                            <span className="ml-1.5 font-bold text-primary font-mono text-[11px]">
                                                                {feat.value === '-1' ? 'Unlimited' : feat.value}
                                                            </span>
                                                        )}
                                                        {feat.valueType === 'TEXT' && (
                                                            <span className="ml-1.5 font-bold text-primary font-mono text-[11px]">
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
                                    className="btn btn-secondary w-full text-xs font-semibold py-2.5"
                                    onClick={() => onEditPlan(plan)}
                                >
                                    <i className="fas fa-cog mr-1.5"></i> Edit Plan & Limits
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
