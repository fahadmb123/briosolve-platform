import React from 'react';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

export const AdminSubscriptionPlansSkeleton: React.FC = () => {
    return (
        <div>
            <div className="admin-sub-matrix-bar">
                <div className="admin-sub-matrix-info skeleton-shimmer-cell" style={{ width: '60%' }}>
                    <Skeleton width={220} height={22} borderRadius={6} />
                    <Skeleton width="85%" height={14} borderRadius={4} style={{ marginTop: '6px' }} />
                </div>
                <div className="admin-sub-role-switcher skeleton-shimmer-cell" style={{ border: 'none', background: 'transparent' }}>
                    <Skeleton width={160} height={36} borderRadius={8} style={{ marginRight: '6px' }} />
                    <Skeleton width={160} height={36} borderRadius={8} />
                </div>
            </div>

            <div className="admin-sub-cards-grid">
                {[1, 2, 3].map((idx) => (
                    <div key={idx} className="admin-sub-card skeleton-shimmer-cell">
                        <div className="admin-sub-card-header">
                            <div className="admin-sub-card-badges" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                                <Skeleton width={64} height={22} borderRadius={9999} />
                                <Skeleton width={56} height={16} borderRadius={4} />
                            </div>

                            <div style={{ marginBottom: '8px' }}>
                                <Skeleton width="55%" height={24} borderRadius={6} />
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
                                <Skeleton width="95%" height={14} borderRadius={4} />
                                <Skeleton width="75%" height={14} borderRadius={4} />
                            </div>

                            <div className="admin-sub-card-price-row" style={{ marginTop: '8px' }}>
                                <Skeleton width={130} height={36} borderRadius={6} />
                            </div>
                        </div>

                        <div className="admin-sub-card-body">
                            <div>
                                <div style={{ marginBottom: '12px' }}>
                                    <Skeleton width={120} height={14} borderRadius={4} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                                    {[1, 2, 3, 4].map((fIdx) => (
                                        <div
                                            key={fIdx}
                                            className="skeleton-shimmer-cell"
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                padding: '8px 12px',
                                                borderRadius: '8px',
                                                background: 'var(--surface-elevated, #1c1c1f)',
                                                border: '1px solid var(--border, #27272a)'
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                                                <Skeleton circle width={16} height={16} />
                                                <Skeleton width="60%" height={14} borderRadius={4} />
                                            </div>
                                            <Skeleton width={44} height={18} borderRadius={4} />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <Skeleton width="100%" height={38} borderRadius={8} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
