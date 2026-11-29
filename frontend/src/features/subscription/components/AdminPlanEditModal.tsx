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

    const handleFeatureValueChange = (index: number, val: string) => {
        const next = [...features];
        next[index].value = val;
        setFeatures(next);
    };

    const handleSave = () => {
        onSave({
            ...plan,
            name,
            price: Number(price),
            description,
            isActive,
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
            maxWidth="max-w-2xl"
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
            <div className="admin-sub-modal-content">
                <div className="admin-sub-form-row">
                    <div className="admin-sub-form-group">
                        <label className="admin-sub-form-label">
                            Plan Display Name
                        </label>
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
                        </label>
                        <input
                            type="number"
                            min="0"
                            className="admin-sub-form-input"
                            value={price}
                            onChange={(e) => setPrice(Number(e.target.value))}
                        />
                    </div>
                </div>

                <div className="admin-sub-form-group">
                    <label className="admin-sub-form-label">
                        Marketing Tagline / Summary
                    </label>
                    <textarea
                        rows={2}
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
                            Toggle whether users can select and subscribe to this tier.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }}
                    />
                </div>

                <div>
                    <h4 className="admin-sub-form-label" style={{ marginBottom: '8px' }}>
                        Entitlements & Feature Limits
                    </h4>
                    <div className="admin-sub-features-editor-list">
                        {features.map((feat, idx) => (
                            <div key={feat.code} className="admin-sub-feature-edit-row">
                                <div style={{ paddingRight: '12px' }}>
                                    <span style={{ fontWeight: 600, color: 'var(--text)', display: 'block', fontSize: '0.8125rem' }}>
                                        {feat.name}
                                    </span>
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                        {feat.code}
                                    </span>
                                </div>
                                <div style={{ width: '130px' }}>
                                    {feat.valueType === 'BOOLEAN' ? (
                                        <select
                                            className="admin-sub-form-input"
                                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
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
                                            style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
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
        </AdminModal>
    );
};
