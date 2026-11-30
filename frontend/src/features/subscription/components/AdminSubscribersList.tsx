import React, { useState, useMemo } from 'react';
import { AdminTable, type TableColumn } from '../../admin/components/AdminTable';
import type { AdminSubscriberItem } from '../types/subscription.types';

interface AdminSubscribersListProps {
    subscribers: AdminSubscriberItem[];
    onSelectSubscriber: (subscriber: AdminSubscriberItem) => void;
    isLoading?: boolean;
}

export const AdminSubscribersList: React.FC<AdminSubscribersListProps> = ({
    subscribers,
    onSelectSubscriber,
    isLoading = false
}) => {
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('ALL');
    const [tierFilter, setTierFilter] = useState<string>('ALL');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');

    const filteredSubscribers = useMemo(() => {
        return subscribers.filter((sub) => {
            const matchesSearch =
                !search.trim() ||
                sub.userName.toLowerCase().includes(search.toLowerCase()) ||
                sub.userEmail.toLowerCase().includes(search.toLowerCase());

            const matchesRole = roleFilter === 'ALL' || sub.role === roleFilter;
            const matchesTier = tierFilter === 'ALL' || sub.planTier === tierFilter;
            const matchesStatus = statusFilter === 'ALL' || sub.status === statusFilter;

            return matchesSearch && matchesRole && matchesTier && matchesStatus;
        });
    }, [subscribers, search, roleFilter, tierFilter, statusFilter]);

    const handleReset = () => {
        setSearch('');
        setRoleFilter('ALL');
        setTierFilter('ALL');
        setStatusFilter('ALL');
    };

    const columns: TableColumn<AdminSubscriberItem>[] = [
        {
            key: 'user',
            header: 'Subscriber',
            render: (item) => (
                <div className="admin-sub-user-cell">
                    <div className="admin-sub-user-avatar">
                        {item.userName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="admin-sub-user-name">{item.userName}</span>
                            <span className="badge badge-neutral text-xs" style={{ fontSize: '10px', padding: '1px 6px' }}>
                                {item.role}
                            </span>
                        </div>
                        <span className="admin-sub-user-email">{item.userEmail}</span>
                    </div>
                </div>
            )
        },
        {
            key: 'plan',
            header: 'Current Tier',
            render: (item) => (
                <div>
                    <span
                        className={`badge text-xs ${
                            item.planTier === 'FREE'
                                ? 'badge-neutral'
                                : item.planTier === 'PLUS' || item.planTier === 'PRO'
                                ? 'badge-pending'
                                : 'badge-verified'
                        }`}
                    >
                        {item.planName}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                        ₹{item.price.toLocaleString()} / {item.billingPeriod.toLowerCase()}
                    </span>
                </div>
            )
        },
        {
            key: 'status',
            header: 'Status',
            render: (item) => (
                <span
                    className={`badge text-xs ${
                        item.status === 'ACTIVE'
                            ? 'badge-verified'
                            : item.status === 'CANCELED'
                            ? 'badge-danger-alert'
                            : 'badge-pending'
                    }`}
                >
                    {item.status}
                </span>
            )
        },
        {
            key: 'period',
            header: 'Billing Cycle',
            render: (item) => {
                const end = new Date(item.currentPeriodEnd);
                const daysLeft = Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                return (
                    <div>
                        <span style={{ fontSize: '0.8125rem', color: 'var(--text)', display: 'block' }}>
                            Renews {end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span
                            style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                color: daysLeft > 5 ? 'var(--text-muted)' : daysLeft >= 0 ? '#F59E0B' : '#EF4444'
                            }}
                        >
                            {daysLeft > 0 ? `${daysLeft} days remaining` : 'Expired'}
                        </span>
                    </div>
                );
            }
        },
        {
            key: 'ai_usage',
            header: 'AI Token Usage',
            render: (item) => {
                const percentage =
                    item.tokensLimit > 0
                        ? Math.min(100, Math.round((item.tokensUsed / item.tokensLimit) * 100))
                        : item.planTier === 'PREMIUM'
                        ? 10
                        : 0;

                const barColor = percentage > 85 ? '#EF4444' : percentage > 60 ? '#F59E0B' : 'var(--primary)';

                return (
                    <div className="admin-sub-token-bar-container">
                        <div className="admin-sub-token-bar-labels">
                            <span style={{ color: 'var(--text)' }}>{item.tokensUsed.toLocaleString()}</span>
                            <span style={{ color: 'var(--text-muted)' }}>
                                {item.tokensLimit > 0 ? item.tokensLimit.toLocaleString() : '∞'}
                            </span>
                        </div>
                        <div className="admin-sub-token-bar-bg">
                            <div
                                className="admin-sub-token-bar-fill"
                                style={{ width: `${percentage}%`, backgroundColor: barColor }}
                            ></div>
                        </div>
                    </div>
                );
            }
        },
        {
            key: 'actions',
            header: 'Actions',
            render: (item) => (
                <button
                    type="button"
                    className="btn btn-secondary text-xs"
                    style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                    onClick={() => onSelectSubscriber(item)}
                >
                    <i className="fas fa-sliders-h" style={{ marginRight: '4px' }}></i> Manage
                </button>
            )
        }
    ];

    return (
        <div>
            <div className="admin-sub-filter-row">
                <div className="admin-sub-search-wrap">
                    <i className="fas fa-search admin-sub-search-icon"></i>
                    <input
                        type="text"
                        className="admin-sub-search-input"
                        placeholder="Search subscriber name or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                    <select
                        className="admin-sub-filter-select"
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                    >
                        <option value="ALL">All Roles</option>
                        <option value="CUSTOMER">Customers</option>
                        <option value="PROVIDER">Providers</option>
                    </select>

                    <select
                        className="admin-sub-filter-select"
                        value={tierFilter}
                        onChange={(e) => setTierFilter(e.target.value)}
                    >
                        <option value="ALL">All Tiers</option>
                        <option value="FREE">Free</option>
                        <option value="PLUS">Plus</option>
                        <option value="PRO">Pro</option>
                        <option value="PREMIUM">Premium</option>
                    </select>

                    <select
                        className="admin-sub-filter-select"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="CANCELED">Canceled</option>
                        <option value="PAST_DUE">Past Due</option>
                    </select>

                    {(search || roleFilter !== 'ALL' || tierFilter !== 'ALL' || statusFilter !== 'ALL') && (
                        <button
                            type="button"
                            className="btn btn-secondary text-xs"
                            style={{ padding: '0.55rem 0.85rem' }}
                            onClick={handleReset}
                        >
                            <i className="fas fa-undo" style={{ marginRight: '4px' }}></i> Reset
                        </button>
                    )}
                </div>
            </div>

            <AdminTable
                columns={columns}
                data={filteredSubscribers}
                isLoading={isLoading}
                keyExtractor={(item) => item.id}
                emptyMessage="No subscribers found matching the selected filters."
            />
        </div>
    );
};
