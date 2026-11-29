import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useTopDemandedServices } from '../hooks/useTopDemandedServices';
import { useAddProviderServices } from '../hooks/useTradeService';
import { useAuthStore } from '../../auth/stores/auth.store';
import './TopDemandedServicesModal.css';

interface TopDemandedServicesModalProps {
    isOpen: boolean;
    onClose: () => void;
    onServiceAdded?: () => void;
    categories?: { id: string; name: string }[];
}

export const TopDemandedServicesModal: React.FC<TopDemandedServicesModalProps> = ({
    isOpen,
    onClose,
    onServiceAdded,
    categories = []
}) => {
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
    const [addedServiceIds, setAddedServiceIds] = useState<Set<string>>(new Set());

    const { data: topServicesRes, isLoading, refetch } = useTopDemandedServices(
        selectedCategoryId || undefined,
        isOpen
    );

    const addProviderServices = useAddProviderServices();

    if (!isOpen) return null;

    const topServices = topServicesRes?.data?.services || [];
    const totalRequests = topServicesRes?.data?.totalTrackedRequests || 0;

    const handleAddService = (serviceId: string, serviceName: string) => {
        addProviderServices.mutate([serviceId], {
            onSuccess: () => {
                setAddedServiceIds((prev) => new Set(prev).add(serviceId));
                toast.success(`Added "${serviceName}" to your active services`);
                useAuthStore.getState().fetchUser();
                onServiceAdded?.();
                refetch();
            }
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="top-demanded-dialog">
                <div className="top-demanded-header">
                    <div className="flex items-center gap-3">
                        <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center"
                            style={{
                                background: 'linear-gradient(135deg, rgba(255, 121, 0, 0.2) 0%, rgba(255, 184, 0, 0.2) 100%)',
                                color: '#FF7900'
                            }}
                        >
                            <i className="fas fa-bolt text-lg"></i>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-text mb-0">Top In-Demand Services</h3>
                                <span className="top-demanded-category-pill">AI Market Insights</span>
                            </div>
                            <p className="text-xs text-secondary mb-0">
                                Real database statistics on requested services. Add high-demand services to win more jobs.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary hover:text-text hover:bg-surface-elevated transition-colors"
                    >
                        <i className="fas fa-times text-sm"></i>
                    </button>
                </div>

                <div className="px-6 py-3 border-bottom flex items-center justify-between flex-wrap gap-3" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-secondary font-medium">Filter by category:</span>
                        <select
                            value={selectedCategoryId}
                            onChange={(e) => setSelectedCategoryId(e.target.value)}
                            className="text-xs px-2.5 py-1.5 rounded-lg border bg-surface text-text font-medium"
                            style={{ borderColor: 'var(--border)' }}
                        >
                            <option value="">All Categories</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="text-xs text-secondary">
                        <span className="font-semibold text-text">{totalRequests}</span> total market requests analyzed
                    </div>
                </div>

                <div className="top-demanded-body">
                    {isLoading ? (
                        <div className="text-center py-12">
                            <i className="fas fa-circle-notch fa-spin text-2xl text-primary mb-3"></i>
                            <p className="text-xs text-secondary">Analyzing market request trends...</p>
                        </div>
                    ) : topServices.length === 0 ? (
                        <div className="text-center py-12 px-4 border border-dashed rounded-xl" style={{ borderColor: 'var(--border)' }}>
                            <i className="fas fa-chart-line text-3xl text-secondary mb-3"></i>
                            <p className="font-semibold text-text text-sm mb-1">No Demand Data Yet</p>
                            <p className="text-xs text-secondary mb-0">
                                As customer service requests and quotations are submitted, top trends will appear here.
                            </p>
                        </div>
                    ) : (
                        topServices.map((item, index) => {
                            const isOffered = item.alreadyOffered || addedServiceIds.has(item.serviceId);
                            const rankClass = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : 'rank-other';

                            return (
                                <div key={item.serviceId} className="top-demanded-card">
                                    <div className="flex items-start gap-3.5">
                                        <div className={`top-demanded-rank ${rankClass}`}>
                                            #{index + 1}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-bold text-sm text-text">
                                                    {item.serviceName}
                                                </span>
                                                <span className="top-demanded-category-pill">
                                                    {item.categoryName}
                                                </span>
                                            </div>
                                            {item.description && (
                                                <p className="text-xs text-secondary mt-1 mb-0 line-clamp-1">
                                                    {item.description}
                                                </p>
                                            )}
                                            <div className="top-demanded-metrics">
                                                <span className="top-demanded-metric-pill">
                                                    <i className="fas fa-file-invoice text-primary"></i>
                                                    {item.requestCount} Request{item.requestCount !== 1 ? 's' : ''}
                                                </span>
                                                <span className="top-demanded-metric-pill">
                                                    <i className="fas fa-check-circle text-success"></i>
                                                    {item.completedCount} Completed
                                                </span>
                                                {item.averagePrice > 0 && (
                                                    <span className="top-demanded-metric-pill">
                                                        <i className="fas fa-tag text-warning"></i>
                                                        ${item.averagePrice.toFixed(0)} avg
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex-shrink-0">
                                        {isOffered ? (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success/10 text-success border border-success/20">
                                                <i className="fas fa-check"></i>
                                                <span>Active in Profile</span>
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleAddService(item.serviceId, item.serviceName)}
                                                disabled={addProviderServices.isPending}
                                                className="btn btn-primary btn-xs flex items-center gap-1.5"
                                            >
                                                {addProviderServices.isPending ? (
                                                    <i className="fas fa-spinner fa-spin text-xs"></i>
                                                ) : (
                                                    <i className="fas fa-plus text-xs"></i>
                                                )}
                                                <span>Add Service</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="p-4 border-t flex justify-end" style={{ borderColor: 'var(--border)' }}>
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn btn-outline btn-sm px-4"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};
