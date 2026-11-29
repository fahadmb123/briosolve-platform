import React, { useState, useMemo } from 'react';
import { AdminTable, type TableColumn } from '../../admin/components/AdminTable';
import type { AdminSubscriberItem } from '../types/subscription.types';

interface AdminSubscribersListProps {
    subscribers: AdminSubscriberItem[];
    onSelectSubscriber: (subscriber: AdminSubscriberItem) => void;
}

export const AdminSubscribersList: React.FC<AdminSubscribersListProps> = ({
    subscribers,
    onSelectSubscriber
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
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs shrink-0 border border-primary/30">
                        {item.userName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-text text-sm">{item.userName}</span>
                            <span className="badge badge-neutral text-[10px] py-0 px-1.5 font-mono">
                                {item.role}
                            </span>
                        </div>
                        <span className="text-xs text-text-secondary block font-mono">{item.userEmail}</span>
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
                    <span className="text-[11px] text-text-muted block mt-0.5">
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
                        <span className="text-xs text-text block">
                            Renews {end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span
                            className={`text-[11px] ${
                                daysLeft > 5
                                    ? 'text-text-muted'
                                    : daysLeft >= 0
                                    ? 'text-amber-500 font-semibold'
                                    : 'text-rose-500 font-semibold'
                            }`}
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

                return (
                    <div className="w-36">
                        <div className="flex justify-between items-center text-[11px] mb-1">
                            <span className="font-mono text-text">{item.tokensUsed.toLocaleString()}</span>
                            <span className="text-text-muted font-mono">
                                {item.tokensLimit > 0 ? item.tokensLimit.toLocaleString() : '∞'}
                            </span>
                        </div>
                        <div className="w-full bg-surface-elevated rounded-full h-1.5 overflow-hidden border border-border">
                            <div
                                className={`h-1.5 rounded-full ${
                                    percentage > 85 ? 'bg-rose-500' : percentage > 60 ? 'bg-amber-500' : 'bg-primary'
                                }`}
                                style={{ width: `${percentage}%` }}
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
                    className="btn btn-secondary text-xs py-1 px-3"
                    onClick={() => onSelectSubscriber(item)}
                >
                    <i className="fas fa-sliders-h mr-1"></i> Manage
                </button>
            )
        }
    ];

    return (
        <div className="space-y-4">
            <div className="admin-filter-bar flex flex-wrap items-center gap-3 p-3 rounded-xl border border-border bg-surface">
                <div className="admin-search-input flex-1 min-w-[220px] relative">
                    <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs"></i>
                    <input
                        type="text"
                        className="input-field w-full text-xs pl-8 py-2"
                        placeholder="Search subscriber name or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        className="input-field text-xs py-2 px-3"
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                    >
                        <option value="ALL">All Roles</option>
                        <option value="CUSTOMER">Customers</option>
                        <option value="PROVIDER">Providers</option>
                    </select>

                    <select
                        className="input-field text-xs py-2 px-3"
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
                        className="input-field text-xs py-2 px-3"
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
                            className="btn btn-secondary text-xs py-2 px-3"
                            onClick={handleReset}
                        >
                            <i className="fas fa-undo mr-1"></i> Reset
                        </button>
                    )}
                </div>
            </div>

            <AdminTable
                columns={columns}
                data={filteredSubscribers}
                isLoading={false}
                keyExtractor={(item) => item.id}
                emptyMessage="No subscribers found matching the selected filters."
            />
        </div>
    );
};
