import React, { useState, useMemo } from 'react';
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
    existingServiceIds?: string[];
}

export const TopDemandedServicesModal: React.FC<TopDemandedServicesModalProps> = ({
    isOpen,
    onClose,
    onServiceAdded,
    categories = [],
    existingServiceIds = []
}) => {
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
    const [addedServiceIds, setAddedServiceIds] = useState<Set<string>>(new Set());

    const existingIdsSet = useMemo(() => new Set(existingServiceIds), [existingServiceIds]);

    const { data: topServicesRes, isLoading, refetch } = useTopDemandedServices(
        selectedCategoryId || undefined,
        isOpen
    );

    const addProviderServices = useAddProviderServices();

    if (!isOpen) return null;

    const topServices = topServicesRes?.data?.services || [];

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
                                Most requested services in your market. Add them to receive direct job requests.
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

                <div className="px-6 py-2.5 border-bottom flex items-center justify-between flex-wrap gap-3" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-secondary font-medium">Category:</span>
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
                </div>

                <div className="top-demanded-body">
                    {isLoading ? (
                        <div className="text-center py-12">
                            <i className="fas fa-circle-notch fa-spin text-2xl text-primary mb-3"></i>
                            <p className="text-xs text-secondary">Loading market demand...</p>
                        </div>
                    ) : topServices.length === 0 ? (
                        <div className="text-center py-12 px-4 border border-dashed rounded-xl" style={{ borderColor: 'var(--border)' }}>
                            <i className="fas fa-chart-line text-3xl text-secondary mb-3"></i>
                            <p className="font-semibold text-text text-sm mb-1">No Demand Data Yet</p>
                            <p className="text-xs text-secondary mb-0">
                                As customer service requests are created, top services will appear here.
                            </p>
                        </div>
                    ) : (
                        topServices.map((item, index) => {
                            const isOffered = Boolean(
                                item.isOfferedByProvider ||
                                item.alreadyOffered ||
                                existingIdsSet.has(item.serviceId) ||
                                addedServiceIds.has(item.serviceId)
                            );
                            const rankClass = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : 'rank-other';

                            return (
                                <div key={item.serviceId} className="top-demanded-card">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className={`top-demanded-rank ${rankClass}`}>
                                            #{index + 1}
                                        </div>
                                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                                            <span className="font-bold text-sm text-text truncate">
                                                {item.serviceName}
                                            </span>
                                            <span className="top-demanded-category-pill">
                                                {item.categoryName}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex-shrink-0">
                                        {isOffered ? (
                                            <button
                                                type="button"
                                                disabled
                                                className="btn btn-outline btn-xs flex items-center gap-1.5 cursor-default"
                                                style={{
                                                    borderColor: '#10B981',
                                                    color: '#10B981',
                                                    backgroundColor: 'rgba(16, 185, 129, 0.08)'
                                                }}
                                            >
                                                <i className="fas fa-check text-xs"></i>
                                                <span>Added</span>
                                            </button>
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
