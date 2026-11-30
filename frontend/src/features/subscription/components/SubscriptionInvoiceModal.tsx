import React from 'react';
import './SubscriptionInvoiceModal.css';

export interface SubscriptionInvoiceData {
    id: string;
    planName: string;
    tier: string;
    amount: number;
    currency?: string;
    billingPeriod?: string;
    createdAt?: string;
    paymentId?: string;
    orderId?: string;
    paymentMethod?: string;
    userName?: string;
    userEmail?: string;
    userRole?: string;
}

interface SubscriptionInvoiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    invoice: SubscriptionInvoiceData | null;
}

export const SubscriptionInvoiceModal: React.FC<SubscriptionInvoiceModalProps> = ({
    isOpen,
    onClose,
    invoice
}) => {
    if (!isOpen || !invoice) return null;

    const invoiceDate = invoice.createdAt ? new Date(invoice.createdAt) : new Date();
    const formattedDate = invoiceDate.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });

    const docNum = `INV-SUB-${invoice.id.slice(0, 8).toUpperCase()}`;
    const amount = invoice.amount || 0;
    const subtotal = Math.round(amount / 1.18);
    const taxAmount = amount - subtotal;

    return (
        <div className="sub-invoice-overlay" onClick={onClose}>
            <div className="sub-invoice-dialog" onClick={(e) => e.stopPropagation()}>
                <div className="sub-invoice-action-bar">
                    <div className="sub-invoice-action-bar-left">
                        <i className="fas fa-file-invoice-dollar" />
                        <span>Official Subscription Tax Invoice</span>
                    </div>

                    <div className="sub-invoice-action-bar-right">
                        <button
                            type="button"
                            className="sub-invoice-btn-print"
                            onClick={() => window.print()}
                        >
                            <i className="fas fa-print" />
                            <span>Print / Save PDF</span>
                        </button>

                        <button
                            type="button"
                            className="sub-invoice-btn-close"
                            onClick={onClose}
                            aria-label="Close invoice"
                        >
                            <i className="fas fa-times" />
                        </button>
                    </div>
                </div>

                <div className="sub-invoice-paper">
                    <div className="sub-invoice-header">
                        <div>
                            <h2 className="sub-invoice-brand-title">BrioSolve</h2>
                            <p className="sub-invoice-brand-sub">Platform Services & Intelligent Scoping</p>
                        </div>

                        <div className="sub-invoice-doc-type">
                            <span className="sub-invoice-doc-badge">Tax Invoice</span>
                            <p className="sub-invoice-doc-num">{docNum}</p>
                            <p className="sub-invoice-doc-date">Issued: {formattedDate}</p>
                        </div>
                    </div>

                    <div className="sub-invoice-parties">
                        <div className="sub-invoice-party-col">
                            <h5>Issued By</h5>
                            <p className="sub-invoice-party-name">BrioSolve Marketplace Inc.</p>
                            <p className="sub-invoice-party-detail">GSTIN: 29AAACB1234F1Z9</p>
                            <p className="sub-invoice-party-detail">Support: billing@briosolve.com</p>
                            <p className="sub-invoice-party-detail">Bengaluru, Karnataka, India</p>
                        </div>

                        <div className="sub-invoice-party-col">
                            <h5>Billed To</h5>
                            <p className="sub-invoice-party-name">{invoice.userName || 'Subscriber'}</p>
                            <p className="sub-invoice-party-detail">{invoice.userEmail || 'subscriber@example.com'}</p>
                            <p className="sub-invoice-party-detail">Account Type: {invoice.userRole || 'Member'}</p>
                            <p className="sub-invoice-party-detail">Place of Supply: India</p>
                        </div>
                    </div>

                    <table className="sub-invoice-table">
                        <thead>
                            <tr>
                                <th>Item & Description</th>
                                <th>HSN / SAC</th>
                                <th>Billing Cycle</th>
                                <th>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>
                                    <strong>{invoice.planName}</strong>
                                    <div style={{ color: '#64748b', fontSize: '0.8125rem', marginTop: '2px' }}>
                                        {invoice.tier} Membership Tier Entitlement & AI Quota
                                    </div>
                                </td>
                                <td>998313</td>
                                <td style={{ textTransform: 'capitalize' }}>
                                    {invoice.billingPeriod?.toLowerCase() || 'Monthly'}
                                </td>
                                <td>{amount === 0 ? 'Free' : `₹${subtotal.toLocaleString('en-IN')}`}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div className="sub-invoice-totals">
                        <div className="sub-invoice-totals-box">
                            <div className="sub-invoice-total-row">
                                <span>Taxable Amount</span>
                                <span>{amount === 0 ? '₹0' : `₹${subtotal.toLocaleString('en-IN')}`}</span>
                            </div>
                            <div className="sub-invoice-total-row">
                                <span>Integrated GST (18%)</span>
                                <span>{amount === 0 ? '₹0' : `₹${taxAmount.toLocaleString('en-IN')}`}</span>
                            </div>
                            <div className="sub-invoice-total-row grand-total">
                                <span>Total Paid</span>
                                <span>{amount === 0 ? '₹0' : `₹${amount.toLocaleString('en-IN')}`}</span>
                            </div>
                        </div>
                    </div>

                    <div className="sub-invoice-payment-stamp">
                        <div className="sub-invoice-payment-stamp-left">
                            <div className="sub-invoice-payment-stamp-icon">
                                <i className="fas fa-check" />
                            </div>
                            <div>
                                <p className="sub-invoice-stamp-status">Payment Verified & Settled</p>
                                <p className="sub-invoice-stamp-sub">
                                    Method: {invoice.paymentMethod || 'Razorpay Online Gateway'}
                                </p>
                            </div>
                        </div>

                        <div className="sub-invoice-stamp-meta">
                            {invoice.paymentId && <div>Ref: {invoice.paymentId}</div>}
                            {invoice.orderId && <div>Order: {invoice.orderId}</div>}
                        </div>
                    </div>

                    <p className="sub-invoice-footer-note">
                        This is an official computer-generated receipt for your platform membership subscription.
                    </p>
                </div>
            </div>
        </div>
    );
};
