import React, { useState, useEffect } from 'react';
import { AdminModal } from '../../admin/components/AdminModal';
import type { AdminPlanItem } from '../types/subscription.types';

interface AdminPlanEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    plan: AdminPlanItem | null;
    onSave: (updatedPlan: AdminPlanItem) => void;
}

export const AdminPlanEditModal: React.FC<AdminPlanEditModalProps> = ({
    isOpen,
    onClose,
    plan,
    onSave
}) => {
    const [name, setName] = useState('');
    const [price, setPrice] = useState(0);
    const [description, setDescription] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [features, setFeatures] = useState<AdminPlanItem['features']>([]);

    useEffect(() => {
        if (plan) {
            setName(plan.name);
            setPrice(plan.price);
            setDescription(plan.description);
            setIsActive(plan.isActive);
            setFeatures(JSON.parse(JSON.stringify(plan.features)));
        }
    }, [plan]);

    if (!plan) return null;

    const isFreePlan = plan.tier === 'FREE';

    const handleFeatureValueChange = (index: number, val: string) => {
        const next = [...features];
        next[index].value = val;
        setFeatures(next);
    };

    const handleSave = () => {
        onSave({
            ...plan,
            name,
            price: isFreePlan ? 0 : Number(price),
            description,
            isActive: isFreePlan ? true : isActive,
            features
        });
        onClose();
    };

    return (
        <AdminModal
            isOpen={isOpen}
            onClose={onClose}
            title={`Configure ${plan.name} (${plan.targetRole})`}
            icon="fas fa-sliders-h"
            className="admin-sub-plan-modal"
            footer={
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', width: '100%' }}>
                    <button type="button" className="btn btn-secondary text-xs" onClick={onClose}>
                        Cancel
                    </button>
                    <button type="button" className="btn btn-primary text-xs" onClick={handleSave}>
                        <i className="fas fa-check" style={{ marginRight: '6px' }}></i> Save Plan Config
                    </button>
                </div>
            }
        >
            <div className="admin-sub-modal-2col">
                <div className="admin-sub-modal-col">
                    <div className="admin-sub-form-group">
                        <label className="admin-sub-form-label">Plan Display Name</label>
                        <input
                            type="text"
                            className="admin-sub-form-input"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>

                    <div className="admin-sub-form-group">
                        <label className="admin-sub-form-label">
                            Price ({plan.currency} / {plan.billingPeriod.toLowerCase()})
                            {isFreePlan && (
                                <span style={{ marginLeft: '6px', color: 'var(--text-muted)', textTransform: 'none', fontWeight: 500 }}>
                                    (Free - Locked at ₹0)
                                </span>
                            )}
                        </label>
                        <input
                            type="number"
                            min="0"
                            className="admin-sub-form-input"
                            value={isFreePlan ? 0 : price}
                            disabled={isFreePlan}
                            style={isFreePlan ? { opacity: 0.6, cursor: 'not-allowed', backgroundColor: 'var(--surface)' } : undefined}
                            onChange={(e) => setPrice(Number(e.target.value))}
                        />
                    </div>

                    <div className="admin-sub-form-group">
                        <label className="admin-sub-form-label">Marketing Tagline / Summary</label>
                        <textarea
                            rows={3}
                            className="admin-sub-form-input"
                            style={{ resize: 'none' }}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>

                    <div className="admin-sub-toggle-card">
                        <div>
                            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text)', display: 'block' }}>
                                Marketplace Availability
                            </span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>
                                {isFreePlan
                                    ? 'Default tier is permanently active.'
                                    : 'Toggle visibility for new subscriptions.'}
                            </span>
                        </div>
                        <input
                            type="checkbox"
                            checked={isFreePlan ? true : isActive}
                            disabled={isFreePlan}
                            onChange={(e) => setIsActive(e.target.checked)}
                            style={{
                                width: '18px',
                                height: '18px',
                                cursor: isFreePlan ? 'not-allowed' : 'pointer',
                                accentColor: 'var(--primary)',
                                opacity: isFreePlan ? 0.6 : 1
                            }}
                        />
                    </div>
                </div>

                <div className="admin-sub-modal-col">
                    <div className="admin-sub-features-panel">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h4 className="admin-sub-form-label" style={{ margin: 0 }}>
                                Entitlements & Feature Limits
                            </h4>
                            <span className="badge badge-neutral text-xs" style={{ fontSize: '10px' }}>
                                {features.length} Features
                            </span>
                        </div>
                        <div className="admin-sub-features-editor-list" style={{ maxHeight: '290px' }}>
                            {features.map((feat, idx) => (
                                <div key={feat.code} className="admin-sub-feature-edit-row">
                                    <div style={{ paddingRight: '12px', flex: 1 }}>
                                        <span style={{ fontWeight: 600, color: 'var(--text)', display: 'block', fontSize: '0.8125rem' }}>
                                            {feat.name}
                                        </span>
                                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                            {feat.code}
                                        </span>
                                    </div>
                                    <div style={{ width: '110px', flexShrink: 0 }}>
                                        {feat.valueType === 'BOOLEAN' ? (
                                            <select
                                                className="admin-sub-form-input"
                                                style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}
                                                value={feat.value}
                                                onChange={(e) => handleFeatureValueChange(idx, e.target.value)}
                                            >
                                                <option value="true">Enabled</option>
                                                <option value="false">Disabled</option>
                                            </select>
                                        ) : (
                                            <input
                                                type={feat.valueType === 'NUMERIC' ? 'number' : 'text'}
                                                className="admin-sub-form-input"
                                                style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}
                                                value={feat.value}
                                                onChange={(e) => handleFeatureValueChange(idx, e.target.value)}
                                            />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AdminModal>
    );
};
