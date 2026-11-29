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
                <div className="flex justify-end gap-3 w-full">
                    <button type="button" className="btn btn-secondary text-sm" onClick={onClose}>
                        Cancel
                    </button>
                    <button type="button" className="btn btn-primary text-sm" onClick={handleSave}>
                        <i className="fas fa-check mr-2"></i> Save Plan Config
                    </button>
                </div>
            }
        >
            <div className="space-y-4 text-left">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                            Plan Display Name
                        </label>
                        <input
                            type="text"
                            className="input-field w-full text-sm"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                            Price ({plan.currency} / {plan.billingPeriod.toLowerCase()})
                        </label>
                        <input
                            type="number"
                            min="0"
                            className="input-field w-full text-sm"
                            value={price}
                            onChange={(e) => setPrice(Number(e.target.value))}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                        Marketing Tagline / Summary
                    </label>
                    <textarea
                        rows={2}
                        className="input-field w-full text-sm resize-none"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-surface-elevated">
                    <div>
                        <span className="text-sm font-semibold text-text block">Marketplace Availability</span>
                        <span className="text-xs text-text-secondary block">
                            Toggle whether users can select and subscribe to this tier.
                        </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={isActive}
                            onChange={(e) => setIsActive(e.target.checked)}
                            className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-hover peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </label>
                </div>

                <div>
                    <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                        Entitlements & Feature Limits
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {features.map((feat, idx) => (
                            <div
                                key={feat.code}
                                className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-surface text-sm"
                            >
                                <div className="pr-4">
                                    <span className="font-medium text-text block text-xs">{feat.name}</span>
                                    <span className="text-[11px] text-text-muted font-mono">{feat.code}</span>
                                </div>
                                <div className="w-36">
                                    {feat.valueType === 'BOOLEAN' ? (
                                        <select
                                            className="input-field w-full text-xs py-1"
                                            value={feat.value}
                                            onChange={(e) => handleFeatureValueChange(idx, e.target.value)}
                                        >
                                            <option value="true">Enabled (Yes)</option>
                                            <option value="false">Disabled (No)</option>
                                        </select>
                                    ) : (
                                        <input
                                            type={feat.valueType === 'NUMERIC' ? 'number' : 'text'}
                                            className="input-field w-full text-xs py-1"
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
