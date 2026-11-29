import React, { useState, useMemo } from 'react';
import { AdminTable, type TableColumn } from '../../admin/components/AdminTable';
import type { AdminSubscriptionTransaction } from '../types/subscription.types';

interface AdminSubscriptionTransactionsProps {
    transactions: AdminSubscriptionTransaction[];
}

export const AdminSubscriptionTransactions: React.FC<AdminSubscriptionTransactionsProps> = ({
    transactions
}) => {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');

    const filteredTransactions = useMemo(() => {
        return transactions.filter((tx) => {
            const matchesSearch =
                !search.trim() ||
                tx.gatewayPaymentId.toLowerCase().includes(search.toLowerCase()) ||
                tx.gatewayOrderId.toLowerCase().includes(search.toLowerCase()) ||
                tx.userName.toLowerCase().includes(search.toLowerCase()) ||
                tx.userEmail.toLowerCase().includes(search.toLowerCase());

            const matchesStatus = statusFilter === 'ALL' || tx.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [transactions, search, statusFilter]);

    const columns: TableColumn<AdminSubscriptionTransaction>[] = [
        {
            key: 'tx_ref',
            header: 'Gateway Reference',
            render: (item) => (
                <div>
                    <span className="font-mono text-xs font-semibold text-text block flex items-center gap-1.5">
                        <i className="fas fa-fingerprint text-primary text-[11px]"></i>
                        {item.gatewayPaymentId}
                    </span>
                    <span className="font-mono text-[11px] text-text-muted block">
                        {item.gatewayOrderId}
                    </span>
                </div>
            )
        },
        {
            key: 'user',
            header: 'Billed To',
            render: (item) => (
                <div>
                    <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-text text-sm">{item.userName}</span>
                        <span className="badge badge-neutral text-[10px] py-0 px-1 font-mono">
                            {item.role}
                        </span>
                    </div>
                    <span className="text-xs text-text-secondary block font-mono">{item.userEmail}</span>
                </div>
            )
        },
        {
            key: 'plan',
            header: 'Subscription Tier',
            render: (item) => (
                <span className="badge badge-verified text-xs">{item.planName}</span>
            )
        },
        {
            key: 'amount',
            header: 'Amount Paid',
            render: (item) => (
                <span className="font-bold text-text text-sm font-mono">
                    ₹{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
            )
        },
        {
            key: 'method',
            header: 'Method',
            render: (item) => (
                <span className="text-xs text-text-secondary flex items-center gap-1.5">
                    <i className="fas fa-credit-card text-text-muted text-[11px]"></i>
                    {item.paymentMethod}
                </span>
            )
        },
        {
            key: 'status',
            header: 'Payment Status',
            render: (item) => (
                <span
                    className={`badge text-xs ${
                        item.status === 'PAID'
                            ? 'badge-verified'
                            : item.status === 'REFUNDED'
                            ? 'badge-danger-alert'
                            : 'badge-pending'
                    }`}
                >
                    {item.status}
                </span>
            )
        },
        {
            key: 'date',
            header: 'Timestamp',
            render: (item) => (
                <div>
                    <span className="text-xs text-text block">
                        {new Date(item.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                        })}
                    </span>
                    <span className="text-[11px] text-text-muted block">
                        {new Date(item.createdAt).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit'
                        })}
                    </span>
                </div>
            )
        },
        {
            key: 'invoice',
            header: 'Receipt',
            render: (item) => (
                <button
                    type="button"
                    className="btn btn-secondary text-xs py-1 px-2.5"
                    title="Download Tax Invoice"
                    onClick={() => {
                        window.open(item.invoiceUrl || '#', '_blank');
                    }}
                >
                    <i className="fas fa-download mr-1"></i> PDF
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
                        placeholder="Search by Payment ID, Order ID, or user..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="flex items-center gap-2">
                    <select
                        className="input-field text-xs py-2 px-3"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="ALL">All Payment Statuses</option>
                        <option value="PAID">Paid (Success)</option>
                        <option value="PENDING">Pending</option>
                        <option value="REFUNDED">Refunded</option>
                        <option value="FAILED">Failed</option>
                    </select>

                    {(search || statusFilter !== 'ALL') && (
                        <button
                            type="button"
                            className="btn btn-secondary text-xs py-2 px-3"
                            onClick={() => {
                                setSearch('');
                                setStatusFilter('ALL');
                            }}
                        >
                            <i className="fas fa-undo mr-1"></i> Reset
                        </button>
                    )}
                </div>
            </div>

            <AdminTable
                columns={columns}
                data={filteredTransactions}
                isLoading={false}
                keyExtractor={(item) => item.id}
                emptyMessage="No billing transactions found."
            />
        </div>
    );
};
