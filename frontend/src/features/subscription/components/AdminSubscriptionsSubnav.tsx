interface AdminSubscriptionsSubnavProps {
    activeTab: 'plans' | 'subscribers' | 'transactions';
    onTabChange: (tab: 'plans' | 'subscribers' | 'transactions') => void;
    plansCount?: number;
    subscribersCount?: number;
    transactionsCount?: number;
}

export default function AdminSubscriptionsSubnav({
    activeTab,
    onTabChange,
    plansCount,
    subscribersCount,
    transactionsCount
}: AdminSubscriptionsSubnavProps) {
    return (
        <div className="admin-subnav-container">
            <nav className="admin-subnav-tabs" aria-label="Subscription Sections">
                <button
                    type="button"
                    className={`admin-subnav-tab ${activeTab === 'plans' ? 'active' : ''}`}
                    onClick={() => onTabChange('plans')}
                >
                    <i className="fas fa-layer-group text-xs"></i>
                    <span>Subscription Plans</span>
                    {typeof plansCount === 'number' && (
                        <span className="admin-subnav-badge">{plansCount}</span>
                    )}
                </button>
                <button
                    type="button"
                    className={`admin-subnav-tab ${activeTab === 'subscribers' ? 'active' : ''}`}
                    onClick={() => onTabChange('subscribers')}
                >
                    <i className="fas fa-user-check text-xs"></i>
                    <span>Subscribers</span>
                    {typeof subscribersCount === 'number' && (
                        <span className="admin-subnav-badge">{subscribersCount}</span>
                    )}
                </button>
                <button
                    type="button"
                    className={`admin-subnav-tab ${activeTab === 'transactions' ? 'active' : ''}`}
                    onClick={() => onTabChange('transactions')}
                >
                    <i className="fas fa-receipt text-xs"></i>
                    <span>Invoices & Payments</span>
                    {typeof transactionsCount === 'number' && (
                        <span className="admin-subnav-badge">{transactionsCount}</span>
                    )}
                </button>
            </nav>
        </div>
    );
}
