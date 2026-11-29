import React, { useState, useEffect, useMemo } from 'react';
import { AdminModal } from '../../admin/components/AdminModal';
import type { AdminPlanItem } from '../types/subscription.types';
import './AdminPlanEditModal.css';

interface AdminPlanEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    plan: AdminPlanItem | null;
    onSave: (updatedPlan: AdminPlanItem) => Promise<void> | void;
}

const getFeatureDescription = (code: string, targetRole: string): string => {
    switch (code) {
        case 'voice_video_calling':
        case 'cold_provider_messaging':
            return 'Unlocks voice and video calls (Free users can only use text chat)';
        case 'ai_assistant_access':
            return targetRole === 'PROVIDER'
                ? 'Monthly tokens for AI market insights and high-demand job trends'
                : 'Monthly tokens for AI problem diagnosis and repair guidance';
        case 'provider_services_limit':
            return 'Maximum services provider can list on their public profile';
        case 'commission_rate':
            return 'Platform commission fee deducted per completed booking';
        case 'verified_badge':
            return 'Display a blue verified checkmark on provider profile';
        case 'featured_listing':
            return 'Pin provider profile to the top of customer search results';
        default:
            return '';
    }
};

export const AdminPlanEditModal: React.FC<AdminPlanEditModalProps> = ({
    isOpen,
    onClose,
    plan,
    onSave
}) => {
    const [name, setName] = useState('');
    const [price, setPrice] = useState<number | string>(0);
    const [description, setDescription] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [features, setFeatures] = useState<AdminPlanItem['features']>([]);
    const [touched, setTouched] = useState<Record<string, boolean>>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (plan) {
            setName(plan.name);
            setPrice(plan.price);
            setDescription(plan.description);
            setIsActive(plan.isActive);
            setFeatures(JSON.parse(JSON.stringify(plan.features)));
            setTouched({});
        }
    }, [plan, isOpen]);

    const isFreePlan = plan?.tier === 'FREE';

    const handleFeatureValueChange = (index: number, val: string) => {
        const next = [...features];
        next[index].value = val;
        setFeatures(next);
        setTouched((prev) => ({ ...prev, [`feat_${next[index].code}`]: true }));
    };

    const isDirty = useMemo(() => {
        if (!plan) return false;
        if (name.trim() !== plan.name.trim()) return true;
        if (!isFreePlan && Number(price) !== plan.price) return true;
        if (description.trim() !== plan.description.trim()) return true;
        if (isActive !== plan.isActive) return true;
        if (features.length !== plan.features.length) return true;
        for (let i = 0; i < features.length; i++) {
            if (features[i].value !== plan.features[i].value) return true;
        }
        return false;
    }, [plan, name, price, description, isActive, features, isFreePlan]);

    const errors = useMemo(() => {
        const errs: Record<string, string> = {};
        if (!plan) return errs;

        const trimmedName = name.trim();
        if (!trimmedName) {
            errs.name = 'Plan display name is required.';
        } else if (trimmedName.length < 3) {
            errs.name = 'Plan name must be at least 3 characters.';
        } else if (trimmedName.length > 50) {
            errs.name = 'Plan name cannot exceed 50 characters.';
        }

        if (!isFreePlan) {
            const numPrice = Number(price);
            if (price === '' || isNaN(numPrice)) {
                errs.price = 'Please enter a valid price.';
            } else if (numPrice < 1) {
                errs.price = 'Price must be at least ₹1.';
            } else if (numPrice > 500000) {
                errs.price = 'Price cannot exceed ₹5,00,000.';
            }
        }

        const trimmedDesc = description.trim();
        if (!trimmedDesc) {
            errs.description = 'Marketing summary is required.';
        } else if (trimmedDesc.length < 10) {
            errs.description = 'Summary must be at least 10 characters.';
        } else if (trimmedDesc.length > 250) {
            errs.description = 'Summary cannot exceed 250 characters.';
        }

        for (const f of features) {
            if (f.valueType === 'NUMERIC') {
                const val = Number(f.value);
                if (f.value === '' || isNaN(val)) {
                    errs[`feat_${f.code}`] = 'Valid number required.';
                } else if (val < 0 && val !== -1) {
                    errs[`feat_${f.code}`] = 'Must be ≥ 0 (or -1 for unlimited).';
                }
            }
        }

        return errs;
    }, [plan, name, price, description, features, isFreePlan]);

    const isValid = Object.keys(errors).length === 0;

    if (!plan) return null;

    const handleSave = async () => {
        if (!isDirty || !isValid || isSaving) return;

        try {
            setIsSaving(true);
            await onSave({
                ...plan,
                name: name.trim(),
                price: isFreePlan ? 0 : Number(price),
                description: description.trim(),
                isActive: isFreePlan ? true : isActive,
                features
            });
            onClose();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <AdminModal
            isOpen={isOpen}
            onClose={onClose}
            title={`Edit ${plan.name}`}
            icon="fas fa-sliders-h"
            className="pem-modal-root"
            footer={
                <div className="pem-footer-bar">
                    <div className="pem-footer-status">
                        {isDirty ? (
                            isValid ? (
                                <span style={{ color: '#F59E0B' }}>
                                    <i className="fas fa-circle text-[8px] mr-1"></i> Unsaved changes
                                </span>
                            ) : (
                                <span style={{ color: '#EF4444' }}>
                                    <i className="fas fa-exclamation-circle mr-1"></i> Fix errors to save
                                </span>
                            )
                        ) : (
                            <span>No changes made</span>
                        )}
                    </div>
                    <div className="pem-footer-btns">
                        <button type="button" className="btn btn-secondary text-xs" onClick={onClose}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            className="pem-btn-save"
                            disabled={!isDirty || !isValid || isSaving}
                            onClick={handleSave}
                        >
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </div>
            }
        >
            <div className="pem-content">
                <div className="pem-layout-grid">
                    <div className="pem-pane">
                        <h4 className="pem-pane-heading">
                            Plan Details
                            <span className="badge badge-neutral text-[10px]">{plan.targetRole}</span>
                        </h4>

                        <div className="pem-field">
                            <div className="pem-label-row">
                                <label className="pem-label">Plan Name</label>
                                <span className="pem-char-count">{name.length}/50</span>
                            </div>
                            <input
                                type="text"
                                className={`pem-input-text ${touched.name && errors.name ? 'has-error' : ''}`}
                                value={name}
                                placeholder="e.g. Plus Tier"
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setTouched((prev) => ({ ...prev, name: true }));
                                }}
                            />
                            {touched.name && errors.name && (
                                <span className="pem-error-msg">{errors.name}</span>
                            )}
                        </div>

                        <div className="pem-field">
                            <div className="pem-label-row">
                                <label className="pem-label">Price</label>
                                {isFreePlan && (
                                    <span className="badge badge-neutral text-[10px]">Free Tier (₹0)</span>
                                )}
                            </div>
                            <div className="pem-input-wrapper">
                                <span className="pem-input-prefix">₹</span>
                                <input
                                    type="number"
                                    min="0"
                                    className={`pem-input-text pem-input-with-prefix pem-input-with-suffix ${touched.price && errors.price ? 'has-error' : ''}`}
                                    value={isFreePlan ? 0 : price}
                                    disabled={isFreePlan}
                                    onChange={(e) => {
                                        setPrice(e.target.value);
                                        setTouched((prev) => ({ ...prev, price: true }));
                                    }}
                                />
                                <span className="pem-input-suffix">/ {plan.billingPeriod.toLowerCase()}</span>
                            </div>
                            {touched.price && errors.price && (
                                <span className="pem-error-msg">{errors.price}</span>
                            )}
                        </div>

                        <div className="pem-field">
                            <div className="pem-label-row">
                                <label className="pem-label">Summary</label>
                                <span className="pem-char-count">{description.length}/250</span>
                            </div>
                            <textarea
                                className={`pem-input-text pem-textarea ${touched.description && errors.description ? 'has-error' : ''}`}
                                value={description}
                                placeholder="Short marketing description shown on pricing cards..."
                                onChange={(e) => {
                                    setDescription(e.target.value);
                                    setTouched((prev) => ({ ...prev, description: true }));
                                }}
                            />
                            {touched.description && errors.description && (
                                <span className="pem-error-msg">{errors.description}</span>
                            )}
                        </div>

                        <div className="pem-switch-row">
                            <div className="pem-switch-label-group">
                                <span className="pem-switch-title">Public Availability</span>
                                <span className="pem-switch-sub">
                                    {isFreePlan ? 'Default onboarding tier' : 'Allow new user signups'}
                                </span>
                            </div>
                            <label className="pem-toggle-switch">
                                <input
                                    type="checkbox"
                                    checked={isFreePlan ? true : isActive}
                                    disabled={isFreePlan}
                                    onChange={(e) => setIsActive(e.target.checked)}
                                />
                                <span className="pem-toggle-slider"></span>
                            </label>
                        </div>
                    </div>

                    <div className="pem-pane">
                        <h4 className="pem-pane-heading">
                            Features & Limits
                            <span className="badge badge-neutral text-[10px]">{features.length} Items</span>
                        </h4>

                        <div className="pem-features-stack">
                            {features.map((feat, idx) => {
                                const isUnlimited = feat.value === '-1';
                                const desc = getFeatureDescription(feat.code, plan.targetRole);

                                return (
                                    <div key={feat.code} className="pem-feature-item">
                                        <div className="pem-feature-info">
                                            <span className="pem-feature-title">{feat.name}</span>
                                            {desc && <span className="pem-feature-desc">{desc}</span>}
                                        </div>

                                        <div className="pem-feature-control">
                                            {feat.valueType === 'BOOLEAN' ? (
                                                <label className="pem-toggle-switch">
                                                    <input
                                                        type="checkbox"
                                                        checked={feat.value === 'true'}
                                                        onChange={(e) => {
                                                            handleFeatureValueChange(
                                                                idx,
                                                                e.target.checked ? 'true' : 'false'
                                                            );
                                                        }}
                                                    />
                                                    <span className="pem-toggle-slider"></span>
                                                </label>
                                            ) : feat.valueType === 'NUMERIC' ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    {isUnlimited ? (
                                                        <span className="badge badge-verified text-xs" style={{ padding: '4px 8px' }}>
                                                            Unlimited
                                                        </span>
                                                    ) : (
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            className="pem-feature-num-input"
                                                            value={feat.value}
                                                            onChange={(e) => {
                                                                handleFeatureValueChange(idx, e.target.value);
                                                            }}
                                                        />
                                                    )}
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary text-xs"
                                                        style={{ padding: '3px 8px', fontSize: '11px' }}
                                                        onClick={() => {
                                                            handleFeatureValueChange(
                                                                idx,
                                                                isUnlimited ? '10' : '-1'
                                                            );
                                                        }}
                                                    >
                                                        {isUnlimited ? 'Set Limit' : 'Make Unlimited'}
                                                    </button>
                                                </div>
                                            ) : (
                                                <input
                                                    type="text"
                                                    className="pem-feature-num-input"
                                                    style={{ width: '80px', textAlign: 'center' }}
                                                    value={feat.value}
                                                    onChange={(e) => {
                                                        handleFeatureValueChange(idx, e.target.value);
                                                    }}
                                                />
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </AdminModal>
    );
};
