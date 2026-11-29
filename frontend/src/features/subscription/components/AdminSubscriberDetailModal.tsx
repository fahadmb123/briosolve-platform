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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <div>
                        {subscriber.status === 'ACTIVE' && (
                            <button
                                type="button"
                                className="btn btn-danger text-xs"
                                style={{ padding: '0.45rem 0.85rem' }}
                                onClick={() => {
                                    onCancelSubscription(subscriber.id);
                                    onClose();
                                }}
                            >
                                <i className="fas fa-ban" style={{ marginRight: '6px' }}></i> Cancel Subscription
                            </button>
                        )}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            type="button"
                            className="btn btn-secondary text-xs"
                            style={{ padding: '0.45rem 0.85rem' }}
                            onClick={() => {
                                onExtendPeriod(subscriber.id, 30);
                                onClose();
                            }}
                        >
                            <i className="fas fa-calendar-plus" style={{ marginRight: '6px' }}></i> Extend +30 Days
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary text-xs"
                            style={{ padding: '0.45rem 0.85rem' }}
                            onClick={onClose}
                        >
                            Done
                        </button>
                    </div>
                </div>
            }
        >
            <div className="admin-sub-modal-content">
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        backgroundColor: 'var(--surface-elevated)'
                    }}
                >
                    <div className="admin-sub-user-avatar" style={{ width: '48px', height: '48px', fontSize: '1rem' }}>
                        {subscriber.userName.slice(0, 2).toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text)' }}>
                                {subscriber.userName}
                            </span>
                            <span className="badge badge-neutral text-xs" style={{ fontSize: '10px', padding: '1px 6px' }}>
                                {subscriber.role}
                            </span>
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', fontFamily: 'monospace' }}>
                            {subscriber.userEmail}
                        </span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <span className="badge badge-verified text-xs" style={{ display: 'inline-block', marginBottom: '4px' }}>
                            {subscriber.planName}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>
                            ₹{subscriber.price} / {subscriber.billingPeriod.toLowerCase()}
                        </span>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                    <div style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '2px' }}>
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
                    <div style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '2px' }}>
                            Cycle Started
                        </span>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text)' }}>{startDate}</span>
                    </div>
                    <div style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '2px' }}>
                            Next Renewal
                        </span>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text)' }}>{endDate}</span>
                    </div>
                </div>

                <div style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <i className="fas fa-brain" style={{ color: 'var(--primary)', fontSize: '12px' }}></i> AI Monthly Token Utilization
                        </span>
                        <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                            {subscriber.tokensUsed.toLocaleString()} /{' '}
                            {subscriber.tokensLimit > 0 ? subscriber.tokensLimit.toLocaleString() : 'Unlimited'}
                        </span>
                    </div>
                    <div style={{ width: '100%', height: '8px', borderRadius: '9999px', background: 'var(--surface-elevated)', border: '1px solid var(--border)', overflow: 'hidden' }}>
                        <div
                            style={{
                                width: `${tokenPercentage}%`,
                                height: '100%',
                                backgroundColor: 'var(--primary)',
                                borderRadius: '9999px',
                                transition: 'width 0.3s ease'
                            }}
                        ></div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                        <span>{subscriber.requestsCount} total prompts dispatched</span>
                        <span>{tokenPercentage}% quota consumed</span>
                    </div>
                </div>

                <div style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--surface)', fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Gateway Subscription ID:</span>
                        <span style={{ fontFamily: 'monospace', color: 'var(--text)', fontWeight: 600 }}>
                            {subscriber.gatewaySubscriptionId || 'sub_manual_override'}
                        </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Cancel At Period End:</span>
                        <span style={{ color: 'var(--text)' }}>{subscriber.cancelAtPeriodEnd ? 'Yes (Scheduled)' : 'No'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Member Since:</span>
                        <span style={{ color: 'var(--text)' }}>{new Date(subscriber.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        </AdminModal>
    );
};
