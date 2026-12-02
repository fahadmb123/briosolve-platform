import React, { useState, useMemo } from 'react';
import { AdminTable, type TableColumn } from '../../admin/components/AdminTable';
import type { AdminSubscriptionTransaction } from '../types/subscription.types';
import { SubscriptionInvoiceModal, type SubscriptionInvoiceData } from './SubscriptionInvoiceModal';

interface AdminSubscriptionTransactionsProps {
    transactions: AdminSubscriptionTransaction[];
    isLoading?: boolean;
}

export const AdminSubscriptionTransactions: React.FC<AdminSubscriptionTransactionsProps> = ({
    transactions,
    isLoading = false
}) => {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [selectedInvoice, setSelectedInvoice] = useState<SubscriptionInvoiceData | null>(null);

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
                    <span
                        style={{
                            fontFamily: 'monospace',
                            fontSize: '0.8125rem',
                            fontWeight: 700,
                            color: 'var(--text)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}
                    >
                        <i className="fas fa-fingerprint" style={{ color: 'var(--primary)', fontSize: '11px' }}></i>
                        {item.gatewayPaymentId}
                    </span>
                    <span style={{ fontFamily: 'monospace', fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text)' }}>
                            {item.userName}
                        </span>
                        <span className="badge badge-neutral text-xs" style={{ fontSize: '10px', padding: '1px 6px' }}>
                            {item.role}
                        </span>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace', display: 'block' }}>
                        {item.userEmail}
                    </span>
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
                <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text)', fontFamily: 'monospace' }}>
                    ₹{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
            )
        },
        {
            key: 'method',
            header: 'Method',
            render: (item) => (
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <i className="fas fa-credit-card" style={{ color: 'var(--text-muted)', fontSize: '11px' }}></i>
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
                        item.status === 'COMPLETED'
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
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text)', display: 'block' }}>
                        {new Date(item.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                        })}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>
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
                    className="btn btn-secondary text-xs"
                    style={{ padding: '0.35rem 0.65rem' }}
                    title="Download Tax Invoice"
                    onClick={() => {
                        setSelectedInvoice({
                            id: item.id,
                            planName: item.planName,
                            tier: item.planName,
                            amount: item.amount,
                            currency: item.currency,
                            createdAt: item.createdAt,
                            paymentId: item.gatewayPaymentId,
                            orderId: item.gatewayOrderId,
                            userName: item.userName,
                            userEmail: item.userEmail,
                        });
                    }}
                >
                    <i className="fas fa-download" style={{ marginRight: '4px' }}></i> PDF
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
                        placeholder="Search by Payment ID, Order ID, or user..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <select
                        className="admin-sub-filter-select"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="ALL">All Payment Statuses</option>
                        <option value="COMPLETED">Paid (Success)</option>
                        <option value="PENDING">Pending</option>
                        <option value="REFUNDED">Refunded</option>
                        <option value="FAILED">Failed</option>
                    </select>

                    {(search || statusFilter !== 'ALL') && (
                        <button
                            type="button"
                            className="btn btn-secondary text-xs"
                            style={{ padding: '0.55rem 0.85rem' }}
                            onClick={() => {
                                setSearch('');
                                setStatusFilter('ALL');
                            }}
                        >
                            <i className="fas fa-undo" style={{ marginRight: '4px' }}></i> Reset
                        </button>
                    )}
                </div>
            </div>

            <AdminTable
                columns={columns}
                data={filteredTransactions}
                isLoading={isLoading}
                keyExtractor={(item) => item.id}
                emptyMessage="No billing transactions found."
            />
            <SubscriptionInvoiceModal
                isOpen={Boolean(selectedInvoice)}
                onClose={() => setSelectedInvoice(null)}
                invoice={selectedInvoice}
            />
        </div>
    );
};
