import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AdminModal } from '../../admin/components/AdminModal';
import type { AdminPlanItem } from '../types/subscription.types';
import {
    editSubscriptionPlanSchema,
    type EditSubscriptionPlanFormData
} from '../schemas/subscriptionPlan.schema';
import './AdminPlanEditModal.css';

interface AdminPlanEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    plan: AdminPlanItem | null;
    onSave: (updatedPlan: AdminPlanItem) => Promise<void> | void;
}

const getFeatureDescription = (code: string): string => {
    switch (code) {
        case 'voice_video_calling':
        case 'cold_provider_messaging':
            return 'Unlocks voice and video calls (Free users can only use text chat)';
        case 'ai_assistant_access':
            return 'Monthly AI token allowance for conversations and diagnostics';
        case 'ai_sessions_limit':
            return 'Maximum concurrent active AI chat sessions';
        case 'ai_context_length':
            return 'Number of previous messages remembered per AI conversation';
        case 'provider_services_limit':
            return 'Maximum services provider can list on their public profile';
        case 'verified_badge':
            return 'Display a blue verified checkmark on provider profile';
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
    const [isSaving, setIsSaving] = useState(false);
    const isFreePlan = plan?.tier === 'FREE';

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors, isValid, isDirty }
    } = useForm<EditSubscriptionPlanFormData>({
        resolver: zodResolver(editSubscriptionPlanSchema) as never,
        mode: 'onChange',
        defaultValues: {
            name: '',
            price: 0,
            description: '',
            isFreePlan: false,
            features: []
        }
    });

    useEffect(() => {
        if (plan) {
            reset({
                name: plan.name,
                price: isFreePlan ? 0 : plan.price,
                description: plan.description || '',
                isFreePlan,
                features: plan.features.map((f) => ({
                    id: f.id,
                    code: f.code,
                    name: f.name,
                    valueType: f.valueType,
                    value: f.value
                }))
            });
        }
    }, [plan, isOpen, reset, isFreePlan]);

    if (!plan) return null;

    const watchedName = watch('name') || '';
    const watchedDesc = watch('description') || '';
    const watchedFeatures = watch('features') || [];

    const onSubmit = async (data: EditSubscriptionPlanFormData) => {
        if (!isDirty || !isValid || isSaving) return;

        try {
            setIsSaving(true);
            await onSave({
                ...plan,
                name: data.name.trim(),
                price: isFreePlan ? 0 : Number(data.price),
                description: data.description.trim(),
                isActive: plan.isActive,
                features: data.features.map((f) => ({
                    id: f.id || '',
                    code: f.code,
                    name: f.name,
                    valueType: f.valueType,
                    value: f.value
                }))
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
                            onClick={handleSubmit(onSubmit)}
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
                                <span className="pem-char-count">{watchedName.length}/50</span>
                            </div>
                            <input
                                type="text"
                                className={`pem-input-text ${errors.name ? 'has-error' : ''}`}
                                placeholder="e.g. Plus Tier"
                                {...register('name')}
                            />
                            {errors.name && (
                                <span className="pem-error-msg">{errors.name.message}</span>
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
                                    disabled={isFreePlan}
                                    className={`pem-input-text pem-input-with-prefix pem-input-with-suffix ${errors.price ? 'has-error' : ''}`}
                                    {...register('price', { valueAsNumber: true })}
                                />
                                <span className="pem-input-suffix">/ {plan.billingPeriod.toLowerCase()}</span>
                            </div>
                            {errors.price && (
                                <span className="pem-error-msg">{errors.price.message}</span>
                            )}
                        </div>

                        <div className="pem-field">
                            <div className="pem-label-row">
                                <label className="pem-label">Summary</label>
                                <span className="pem-char-count">{watchedDesc.length}/250</span>
                            </div>
                            <textarea
                                className={`pem-input-text pem-textarea ${errors.description ? 'has-error' : ''}`}
                                placeholder="Short marketing description shown on pricing cards..."
                                {...register('description')}
                            />
                            {errors.description && (
                                <span className="pem-error-msg">{errors.description.message}</span>
                            )}
                        </div>
                    </div>

                    <div className="pem-pane">
                        <h4 className="pem-pane-heading">
                            Features & Limits
                            <span className="badge badge-neutral text-[10px]">{watchedFeatures.length} Items</span>
                        </h4>

                        <div className="pem-features-stack">
                            {watchedFeatures.map((feat, idx) => {
                                const isUnlimited = feat.value === '-1';
                                const desc = getFeatureDescription(feat.code);
                                const featError = errors.features?.[idx]?.value?.message;

                                return (
                                    <div key={feat.code || idx} className="pem-feature-item">
                                        <div className="pem-feature-info">
                                            <span className="pem-feature-title">{feat.name}</span>
                                            {desc && <span className="pem-feature-desc">{desc}</span>}
                                            {featError && (
                                                <span className="pem-error-msg" style={{ marginTop: '3px' }}>
                                                    {featError}
                                                </span>
                                            )}
                                        </div>

                                        <div className="pem-feature-control">
                                            {feat.valueType === 'BOOLEAN' ? (
                                                <label className="pem-toggle-switch">
                                                    <input
                                                        type="checkbox"
                                                        checked={feat.value === 'true'}
                                                        onChange={(e) => {
                                                            setValue(
                                                                `features.${idx}.value`,
                                                                e.target.checked ? 'true' : 'false',
                                                                { shouldValidate: true, shouldDirty: true }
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
                                                            className={`pem-feature-num-input ${featError ? 'has-error' : ''}`}
                                                            {...register(`features.${idx}.value`)}
                                                        />
                                                    )}
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary text-xs"
                                                        style={{ padding: '3px 8px', fontSize: '11px' }}
                                                        onClick={() => {
                                                            setValue(
                                                                `features.${idx}.value`,
                                                                isUnlimited ? '10' : '-1',
                                                                { shouldValidate: true, shouldDirty: true }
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
                                                    {...register(`features.${idx}.value`)}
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
