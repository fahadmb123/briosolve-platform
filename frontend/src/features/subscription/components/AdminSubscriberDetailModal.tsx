import React from 'react';
import { AdminModal } from '../../admin/components/AdminModal';
import type { AdminSubscriberItem } from '../types/subscription.types';

interface AdminSubscriberDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    subscriber: AdminSubscriberItem | null;
    onCancelSubscription: (subscriberId: string) => void;
    onExtendPeriod: (subscriberId: string, days: number) => void;
}

export const AdminSubscriberDetailModal: React.FC<AdminSubscriberDetailModalProps> = ({
    isOpen,
    onClose,
    subscriber,
    onCancelSubscription,
    onExtendPeriod
}) => {
    if (!subscriber) return null;

    const tokenPercentage = subscriber.tokensLimit > 0
        ? Math.min(100, Math.round((subscriber.tokensUsed / subscriber.tokensLimit) * 100))
        : subscriber.planTier === 'PREMIUM'
        ? 15
        : 0;

    const startDate = new Date(subscriber.currentPeriodStart).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });

    const endDate = new Date(subscriber.currentPeriodEnd).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });

    return (
        <AdminModal
            isOpen={isOpen}
            onClose={onClose}
            title={`Subscriber Account: ${subscriber.userName}`}
            icon="fas fa-id-badge"
            maxWidth="max-w-2xl"
            footer={
                <div className="flex justify-between items-center w-full">
                    <div>
                        {subscriber.status === 'ACTIVE' && (
                            <button
                                type="button"
                                className="btn btn-danger text-xs"
                                onClick={() => {
                                    onCancelSubscription(subscriber.id);
                                    onClose();
                                }}
                            >
                                <i className="fas fa-ban mr-1.5"></i> Revoke / Cancel Subscription
                            </button>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            className="btn btn-secondary text-xs"
                            onClick={() => {
                                onExtendPeriod(subscriber.id, 30);
                                onClose();
                            }}
                        >
                            <i className="fas fa-calendar-plus mr-1.5"></i> Extend +30 Days
                        </button>
                        <button type="button" className="btn btn-primary text-xs" onClick={onClose}>
                            Done
                        </button>
                    </div>
                </div>
            }
        >
            <div className="space-y-4 text-left">
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-surface-elevated">
                    <div className="w-12 h-12 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-base border border-primary/30">
                        {subscriber.userName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-text text-base">{subscriber.userName}</span>
                            <span className="badge badge-neutral text-xs font-mono">{subscriber.role}</span>
                        </div>
                        <span className="text-xs text-text-secondary block">{subscriber.userEmail}</span>
                    </div>
                    <div className="text-right">
                        <span className="badge badge-verified text-xs block mb-1">
                            {subscriber.planName}
                        </span>
                        <span className="text-xs text-text-muted">
                            ₹{subscriber.price} / {subscriber.billingPeriod.toLowerCase()}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg border border-border bg-surface">
                        <span className="text-[11px] text-text-muted uppercase font-semibold block mb-0.5">
                            Status
                        </span>
                        <span
                            className={`badge text-xs ${
                                subscriber.status === 'ACTIVE'
                                    ? 'badge-verified'
                                    : subscriber.status === 'CANCELED'
                                    ? 'badge-danger-alert'
                                    : 'badge-pending'
                            }`}
                        >
                            {subscriber.status}
                        </span>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-surface">
                        <span className="text-[11px] text-text-muted uppercase font-semibold block mb-0.5">
                            Cycle Started
                        </span>
                        <span className="text-xs font-medium text-text">{startDate}</span>
                    </div>
                    <div className="p-3 rounded-lg border border-border bg-surface">
                        <span className="text-[11px] text-text-muted uppercase font-semibold block mb-0.5">
                            Next Renewal
                        </span>
                        <span className="text-xs font-medium text-text">{endDate}</span>
                    </div>
                </div>

                <div className="p-3.5 rounded-lg border border-border bg-surface">
                    <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-semibold text-text flex items-center gap-1.5">
                            <i className="fas fa-brain text-primary text-xs"></i> AI Monthly Token Utilization
                        </span>
                        <span className="text-xs font-mono text-text-secondary">
                            {subscriber.tokensUsed.toLocaleString()} /{' '}
                            {subscriber.tokensLimit > 0 ? subscriber.tokensLimit.toLocaleString() : 'Unlimited'}
                        </span>
                    </div>
                    <div className="w-full bg-surface-elevated rounded-full h-2.5 overflow-hidden border border-border-light">
                        <div
                            className="bg-primary h-2.5 rounded-full transition-all duration-300"
                            style={{ width: `${tokenPercentage}%` }}
                        ></div>
                    </div>
                    <div className="flex justify-between items-center text-[11px] text-text-muted mt-1.5">
                        <span>{subscriber.requestsCount} total prompts dispatched</span>
                        <span>{tokenPercentage}% quota consumed</span>
                    </div>
                </div>

                <div className="p-3 rounded-lg border border-border bg-surface text-xs space-y-1.5">
                    <div className="flex justify-between">
                        <span className="text-text-secondary">Gateway Subscription ID:</span>
                        <span className="font-mono text-text">
                            {subscriber.gatewaySubscriptionId || 'sub_manual_override'}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-text-secondary">Cancel At Period End:</span>
                        <span className="text-text">{subscriber.cancelAtPeriodEnd ? 'Yes (Scheduled)' : 'No'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-text-secondary">Member Since:</span>
                        <span className="text-text">{new Date(subscriber.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        </AdminModal>
    );
};
