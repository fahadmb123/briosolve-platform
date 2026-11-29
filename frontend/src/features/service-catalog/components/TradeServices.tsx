import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { useGetCategoriesService } from '../hooks/useCategory';
import {
    useGetProviderServices,
    useAddProviderServices,
    useDeleteProviderService,
    useDeleteProviderCategory
} from '../hooks/useTradeService';
import type { PopulatedProviderService } from '../../settings';
import { useAuthStore } from '../../auth/stores/auth.store';
import { TradeServicesSkeleton } from './TradeServicesSkeleton';
import Skeleton from 'react-loading-skeleton';
import { TopDemandedServicesModal } from './TopDemandedServicesModal';
import './TradeServices.css';

interface CatalogService {
    id: string;
    name: string;
    description?: string | null;
    status: string;
}

interface CatalogCategory {
    id: string;
    name: string;
    description?: string | null;
    image?: string | null;
    status: string;
    services?: CatalogService[];
}

interface CategoryGroup {
    category: {
        id: string;
        name: string;
        status?: string;
    };
    services: PopulatedProviderService[];
}

interface TradeServicesProps {
    onServicesChange?: (info: { total: number; active: number }) => void;
}

const TradeServicesComponent: React.FC<TradeServicesProps> = ({ onServicesChange }) => {
    const { data: categoriesRes, isLoading: isLoadingCategories } = useGetCategoriesService({ page: 1, limit: 100, filter: 'ACTIVE' });
    const { data: providerServicesRes, isLoading: isLoadingProviderServices, refetch: refetchProviderServices } = useGetProviderServices();
    const addProviderServices = useAddProviderServices();
    const deleteProviderService = useDeleteProviderService();
    const deleteProviderCategory = useDeleteProviderCategory();
    const [catalogCategories, setCatalogCategories] = useState<CatalogCategory[]>([]);
    const [providerServices, setProviderServices] = useState<PopulatedProviderService[]>([]);

    const [isAddCategoryModalOpen, setIsAddCategoryModalOpen] = useState(false);
    const [isTopDemandedModalOpen, setIsTopDemandedModalOpen] = useState(false);
    const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

    const [serviceModalCategory, setServiceModalCategory] = useState<{ id: string; name: string } | null>(null);
    const [selectedServiceIdsToAdd, setSelectedServiceIdsToAdd] = useState<string[]>([]);

    const [categoryToDelete, setCategoryToDelete] = useState<{ id: string; name: string } | null>(null);
    const [serviceToDelete, setServiceToDelete] = useState<{ id: string; name: string } | null>(null);

    useEffect(() => {
        if (categoriesRes?.data?.categories) {
            setCatalogCategories(categoriesRes.data.categories as CatalogCategory[]);
        }
    }, [categoriesRes]);

    useEffect(() => {
        if (providerServicesRes?.data) {
            setProviderServices(providerServicesRes.data || []);
        }
    }, [providerServicesRes]);

    const activeServicesCount = useMemo(() => {
        return providerServices.filter(
            (item) => item.service?.status === 'ACTIVE' && item.service?.category?.status === 'ACTIVE'
        ).length;
    }, [providerServices]);

    useEffect(() => {
        onServicesChange?.({ total: providerServices.length, active: activeServicesCount });
    }, [providerServices, activeServicesCount, onServicesChange]);

    const groupedCategories = useMemo(() => {
        const groups: Record<string, CategoryGroup> = {};

        providerServices.forEach((item) => {
            const cat = item.service?.category;
            if (!cat) return;

            if (!groups[cat.id]) {
                groups[cat.id] = {
                    category: { id: cat.id, name: cat.name, status: cat.status },
                    services: []
                };
            }

            groups[cat.id].services.push(item);
        });

        return Object.values(groups);
    }, [providerServices]);

    const availableCategoriesForAdd = useMemo(() => {
        const existingServiceIds = new Set(
            providerServices.map((ps) => ps.service_id || ps.service?.id).filter(Boolean)
        );

        return catalogCategories
            .filter((cat) => cat.status === 'ACTIVE')
            .map((cat) => ({
                ...cat,
                services: (cat.services || []).filter(
                    (s) => s.status === 'ACTIVE' && !existingServiceIds.has(s.id)
                )
            }))
            .filter((cat) => cat.services.length > 0);
    }, [catalogCategories, providerServices]);

    const availableServicesForCurrentCat = useMemo(() => {
        if (!serviceModalCategory) return [];
        const catalogCat = catalogCategories.find(
            (c) => c.id === serviceModalCategory.id && c.status === 'ACTIVE'
        );
        if (!catalogCat) return [];

        const existingServiceIds = new Set(
            providerServices
                .filter((ps) => ps.service?.category?.id === serviceModalCategory.id)
                .map((ps) => ps.service_id || ps.service?.id)
                .filter(Boolean)
        );
        return (catalogCat.services || []).filter(
            (s) => s.status === 'ACTIVE' && !existingServiceIds.has(s.id)
        );
    }, [serviceModalCategory, catalogCategories, providerServices]);

    const handleOpenAddCategoryModal = useCallback(() => {
        setSelectedServiceIds([]);
        setIsAddCategoryModalOpen(true);
    }, []);

    const toggleService = useCallback((serviceId: string) => {
        setSelectedServiceIds((prev) =>
            prev.includes(serviceId)
                ? prev.filter((id) => id !== serviceId)
                : [...prev, serviceId]
        );
    }, []);

    const toggleAllForCategory = useCallback((catServices: CatalogService[]) => {
        const ids = catServices.map((s) => s.id);
        setSelectedServiceIds((prev) => {
            const allSelected = ids.length > 0 && ids.every((id) => prev.includes(id));
            return allSelected
                ? prev.filter((id) => !ids.includes(id))
                : Array.from(new Set([...prev, ...ids]));
        });
    }, []);

    const handleConfirmAddCategories = useCallback(() => {
        if (selectedServiceIds.length === 0) {
            toast.error('Please select at least one service');
            return;
        }

        addProviderServices.mutate(selectedServiceIds, {
            onSuccess: (res) => {
                setProviderServices(res.data || []);
                setIsAddCategoryModalOpen(false);
                setSelectedServiceIds([]);
                toast.success('Categories and services added successfully');
                useAuthStore.getState().fetchUser();
            }
        });
    }, [selectedServiceIds, addProviderServices]);

    const handleOpenAddServiceModal = useCallback((cat: { id: string; name: string }) => {
        setServiceModalCategory(cat);
        setSelectedServiceIdsToAdd([]);
    }, []);

    const toggleServiceCheckboxToAdd = useCallback((serviceId: string) => {
        setSelectedServiceIdsToAdd((prev) =>
            prev.includes(serviceId)
                ? prev.filter((id) => id !== serviceId)
                : [...prev, serviceId]
        );
    }, []);

    const handleConfirmAddServices = useCallback(() => {
        if (!serviceModalCategory) return;
        if (selectedServiceIdsToAdd.length === 0) {
            toast.error('Please select at least one service');
            return;
        }

        addProviderServices.mutate(selectedServiceIdsToAdd, {
            onSuccess: (res) => {
                setProviderServices(res.data || []);
                setServiceModalCategory(null);
                setSelectedServiceIdsToAdd([]);
                toast.success('Services added successfully');
                useAuthStore.getState().fetchUser();
            }
        });
    }, [serviceModalCategory, selectedServiceIdsToAdd, addProviderServices]);

    const handleConfirmDeleteService = useCallback(() => {
        if (!serviceToDelete) return;
        deleteProviderService.mutate(serviceToDelete.id, {
            onSuccess: (res) => {
                setProviderServices(res.data || []);
                setServiceToDelete(null);
                toast.success('Service removed successfully');
                useAuthStore.getState().fetchUser();
            }
        });
    }, [serviceToDelete, deleteProviderService]);

    const handleConfirmRemoveCategory = useCallback(() => {
        if (!categoryToDelete) return;

        deleteProviderCategory.mutate(categoryToDelete.id, {
            onSuccess: (res) => {
                setProviderServices(res.data || []);
                toast.success(`Removed ${categoryToDelete.name} category`);
                useAuthStore.getState().fetchUser();
                setCategoryToDelete(null);
            }
        });
    }, [categoryToDelete, deleteProviderCategory]);

    return (
        <>
            <div className="card p-6 fade-in">
                <div className="flex justify-between items-center mb-6 pb-4 border-bottom flex-wrap gap-3">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h2 className="h5 mb-0 font-bold">My Trade &amp; Services</h2>
                            {!isLoadingProviderServices && (
                                <span className={`badge badge-${activeServicesCount > 0 ? 'success' : 'warning'} text-xs font-semibold px-2 py-0.5`}>
                                    {activeServicesCount > 0
                                        ? `${activeServicesCount} Active`
                                        : (providerServices.length > 0 ? 'Inactive' : 'Action Required')}
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-secondary mb-0">
                            Customize your specialized trade categories and the services you provide.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsTopDemandedModalOpen(true)}
                            className="btn btn-outline btn-sm flex items-center gap-1.5"
                            style={{
                                borderColor: 'rgba(255, 121, 0, 0.35)',
                                color: '#FF7900',
                                backgroundColor: 'rgba(255, 121, 0, 0.05)'
                            }}
                        >
                            <i className="fas fa-bolt text-warning"></i>
                            <span>Top Demanded</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleOpenAddCategoryModal}
                            disabled={isLoadingCategories}
                            className="btn btn-primary btn-sm"
                        >
                            <i className="fas fa-plus mr-1.5"></i> Add Trade Category
                        </button>
                    </div>
                </div>

                {isLoadingProviderServices ? (
                    <TradeServicesSkeleton count={2} />
                ) : groupedCategories.length === 0 ? (
                    <div className="text-center py-10 px-4 border border-dashed rounded-xl my-4" style={{ borderColor: 'var(--border)' }}>
                        <img
                            src="https://res.cloudinary.com/zjhxcdmi/image/upload/v1794756715/no-data-found-logo.png"
                            alt="No data found"
                            style={{ width: '100%', maxWidth: '230px', maxHeight: '160px', objectFit: 'contain', margin: '0 auto 1.25rem', display: 'block', filter: 'drop-shadow(0 10px 24px rgba(0, 0, 0, 0.1))' }}
                        />
                        <p className="font-semibold text-text text-sm mb-1">No Trade Categories Added</p>
                        <p className="text-xs text-secondary mb-4">
                            You have not selected any trade categories yet.
                        </p>
                        <button
                            type="button"
                            onClick={handleOpenAddCategoryModal}
                            disabled={isLoadingCategories}
                            className="btn btn-outline btn-xs"
                        >
                            <i className="fas fa-plus mr-1"></i> Add Category
                        </button>
                    </div>
                ) : (
                    <div className="flex flex-col gap-5 my-2">
                        {groupedCategories.map(({ category, services }) => (
                            <div
                                key={category.id}
                                className="border rounded-xl overflow-hidden"
                                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                            >
                                <div
                                    className="px-5 py-3.5 flex justify-between items-center border-bottom flex-wrap gap-2"
                                    style={{ backgroundColor: 'var(--surface-elevated)' }}
                                >
                                    <div className="flex items-center gap-3">
                                        <div
                                            className="w-8 h-8 rounded-lg flex items-center justify-center text-primary"
                                            style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)' }}
                                        >
                                            <i className="fas fa-wrench text-xs"></i>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-sm text-text capitalize">
                                                    {category.name}
                                                </span>
                                                {category.status !== 'ACTIVE' && (
                                                    <span className="badge badge-warning text-xs px-2 py-0.5 font-medium">
                                                        Inactive
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-xs text-secondary">
                                                ({services.length} services)
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleOpenAddServiceModal(category)}
                                            className="btn btn-outline btn-xs"
                                        >
                                            <i className="fas fa-plus mr-1"></i> Add Service
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCategoryToDelete(category)}
                                            disabled={deleteProviderCategory.isPending}
                                            className="btn btn-outline text-danger btn-xs"
                                            title="Remove Category"
                                        >
                                            <i className="fas fa-trash-alt"></i>
                                        </button>
                                    </div>
                                </div>

                                <div className="p-0">
                                    {services.length === 0 ? (
                                        <div className="text-center py-6 text-xs text-secondary">
                                            No services added to this category yet. Click &quot;+ Add Service&quot; above.
                                        </div>
                                    ) : (
                                        <div className="divide-y" style={{ borderColor: 'var(--border-light, var(--border))' }}>
                                            {services.map((item) => {
                                                const isServiceInactive = item.service?.status !== 'ACTIVE';
                                                const isCategoryInactive = item.service?.category?.status !== 'ACTIVE';
                                                const isInactive = isServiceInactive || isCategoryInactive;

                                                return (
                                                    <div
                                                        key={item.id || item.service_id}
                                                        className="flex justify-between items-center px-5 py-3 hover:bg-surface-elevated transition-colors"
                                                    >
                                                        <div className="flex items-center gap-2.5">
                                                            <i className={`fas fa-check-circle text-xs ${isInactive ? 'text-secondary opacity-40' : 'text-primary'}`}></i>
                                                            <span className={`font-medium text-xs ${isInactive ? 'text-secondary opacity-75' : 'text-text'}`}>
                                                                {item.service?.name}
                                                            </span>
                                                            {isInactive && (
                                                                <span className="badge badge-warning text-xs px-2 py-0.5 ml-2 font-medium">
                                                                    Inactive
                                                                </span>
                                                            )}
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() => setServiceToDelete({ id: item.id || item.service_id, name: item.service?.name || 'this service' })}
                                                            disabled={deleteProviderService.isPending}
                                                            className="text-secondary hover:text-danger text-xs p-1.5 transition-colors cursor-pointer bg-transparent border-0"
                                                            title="Delete Service"
                                                        >
                                                            <i className="fas fa-trash-alt text-xs"></i>
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {isAddCategoryModalOpen && (
                <div className="confirm-modal-overlay">
                    <div className="trade-modal-dialog">
                        <div className="trade-modal-header">
                            <div>
                                <h3 className="trade-modal-title">Add Trade Categories</h3>
                                <p className="trade-modal-subtitle">
                                    Select the trade categories and specific services you want to offer
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsAddCategoryModalOpen(false)}
                                className="trade-modal-close-btn"
                                aria-label="Close"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        <div className="trade-modal-scroll-area">
                            {isLoadingCategories ? (
                                <div className="flex flex-col gap-3 py-2">
                                    {Array.from({ length: 3 }).map((_, i) => (
                                        <div key={`modal-skel-${i}`} className="border rounded-xl p-3.5 flex flex-col gap-2.5" style={{ borderColor: 'rgba(255, 121, 0, 0.15)', backgroundColor: 'var(--surface)' }}>
                                            <div className="flex justify-between items-center">
                                                <Skeleton width={140} height={18} borderRadius={4} />
                                                <Skeleton width={75} height={16} borderRadius={4} />
                                            </div>
                                            <div className="flex flex-wrap gap-2 pt-1">
                                                <Skeleton width={105} height={26} borderRadius={8} />
                                                <Skeleton width={125} height={26} borderRadius={8} />
                                                <Skeleton width={95} height={26} borderRadius={8} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : availableCategoriesForAdd.length === 0 ? (
                                <div className="text-center py-8 text-xs text-secondary">
                                    <i className="fas fa-check-circle text-2xl text-primary mb-2 block opacity-70"></i>
                                    All available services are already added to your profile.
                                </div>
                            ) : (
                                availableCategoriesForAdd.map((category) => {
                                    const isAllSelected =
                                        category.services.length > 0 &&
                                        category.services.every((s) => selectedServiceIds.includes(s.id));
                                    const selectedCount = category.services.filter((s) => selectedServiceIds.includes(s.id)).length;

                                    return (
                                        <div
                                            key={category.id}
                                            className="trade-modal-category-card"
                                        >
                                            <div className="trade-modal-category-header">
                                                <div className="trade-modal-cat-info">
                                                    <div className="trade-modal-cat-icon">
                                                        <i className="fas fa-layer-group"></i>
                                                    </div>
                                                    <div className="flex items-center">
                                                        <span className="trade-modal-cat-title">
                                                            {category.name}
                                                        </span>
                                                        <span className="trade-modal-cat-count">
                                                            {selectedCount > 0 ? `(${selectedCount}/${category.services.length} selected)` : `(${category.services.length} services)`}
                                                        </span>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => toggleAllForCategory(category.services)}
                                                    className="trade-modal-select-all-btn"
                                                >
                                                    {isAllSelected ? 'Deselect All' : 'Select All'}
                                                </button>
                                            </div>

                                            <div className="trade-modal-category-body">
                                                <div className="trade-modal-chips-grid">
                                                    {category.services.map((service) => {
                                                        const isChecked = selectedServiceIds.includes(service.id);
                                                        return (
                                                            <label key={service.id} className={`trade-modal-chip ${isChecked ? 'active' : ''}`}>
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isChecked}
                                                                    onChange={() => toggleService(service.id)}
                                                                    className="trade-modal-chip-input"
                                                                />
                                                                <span className="trade-modal-chip-box">
                                                                    <i className="fas fa-check"></i>
                                                                </span>
                                                                <span className="trade-modal-chip-label">{service.name}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="trade-modal-footer">
                            <div className="trade-modal-counter-badge">
                                <span className="trade-modal-counter-num">{selectedServiceIds.length}</span>
                                <span>service{selectedServiceIds.length !== 1 ? 's' : ''} selected</span>
                            </div>
                            <div className="trade-modal-actions">
                                <button
                                    type="button"
                                    onClick={() => setIsAddCategoryModalOpen(false)}
                                    className="trade-modal-cancel-btn"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmAddCategories}
                                    disabled={selectedServiceIds.length === 0 || addProviderServices.isPending}
                                    className="trade-modal-submit-btn"
                                >
                                    {addProviderServices.isPending && (
                                        <i className="fas fa-spinner fa-spin text-xs"></i>
                                    )}
                                    <span>Add Categories</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {serviceModalCategory && (
                <div className="confirm-modal-overlay">
                    <div className="trade-modal-dialog" style={{ maxWidth: '560px' }}>
                        <div className="trade-modal-header">
                            <div className="trade-modal-cat-info">
                                <div className="trade-modal-cat-icon">
                                    <i className="fas fa-layer-group"></i>
                                </div>
                                <div>
                                    <h3 className="trade-modal-title capitalize">
                                        Add Services to {serviceModalCategory.name}
                                    </h3>
                                    <p className="trade-modal-subtitle">
                                        Select the specific services you want to offer in this category
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setServiceModalCategory(null)}
                                className="trade-modal-close-btn"
                                aria-label="Close"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        <div className="trade-modal-scroll-area">
                            {availableServicesForCurrentCat.length === 0 ? (
                                <div className="text-center py-6 text-xs text-secondary">
                                    All available services in this category are already added.
                                </div>
                            ) : (
                                <div className="trade-modal-category-card">
                                    <div className="trade-modal-category-body">
                                        <div className="trade-modal-chips-grid">
                                            {availableServicesForCurrentCat.map((s) => {
                                                const isChecked = selectedServiceIdsToAdd.includes(s.id);
                                                return (
                                                    <label key={s.id} className={`trade-modal-chip ${isChecked ? 'active' : ''}`}>
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={() => toggleServiceCheckboxToAdd(s.id)}
                                                            className="trade-modal-chip-input"
                                                        />
                                                        <span className="trade-modal-chip-box">
                                                            <i className="fas fa-check"></i>
                                                        </span>
                                                        <span className="trade-modal-chip-label">{s.name}</span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="trade-modal-footer">
                            <div className="trade-modal-counter-badge">
                                <span className="trade-modal-counter-num">{selectedServiceIdsToAdd.length}</span>
                                <span>service{selectedServiceIdsToAdd.length !== 1 ? 's' : ''} selected</span>
                            </div>
                            <div className="trade-modal-actions">
                                <button
                                    type="button"
                                    onClick={() => setServiceModalCategory(null)}
                                    className="trade-modal-cancel-btn"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmAddServices}
                                    disabled={selectedServiceIdsToAdd.length === 0 || addProviderServices.isPending}
                                    className="trade-modal-submit-btn"
                                >
                                    {addProviderServices.isPending && (
                                        <i className="fas fa-spinner fa-spin text-xs"></i>
                                    )}
                                    <span>Add Services</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {categoryToDelete && (
                <div className="confirm-modal-overlay">
                    <div className="confirm-modal-content">
                        <h3 className="h6 mb-2 font-bold text-danger">Remove Trade Category?</h3>
                        <p className="text-xs text-secondary mb-4 leading-relaxed">
                            Are you sure you want to remove <strong className="text-text capitalize">{categoryToDelete.name}</strong> and all its services from your profile?
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setCategoryToDelete(null)}
                                disabled={deleteProviderCategory.isPending}
                                className="btn btn-outline btn-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmRemoveCategory}
                                disabled={deleteProviderCategory.isPending}
                                className="btn btn-danger btn-sm flex items-center gap-1.5"
                                style={{ backgroundColor: '#ef4444', color: '#ffffff', borderColor: '#ef4444' }}
                            >
                                {deleteProviderCategory.isPending && (
                                    <i className="fas fa-spinner fa-spin text-xs"></i>
                                )}
                                <span>Remove Category</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {serviceToDelete && (
                <div className="confirm-modal-overlay">
                    <div className="confirm-modal-content">
                        <h3 className="h6 mb-2 font-bold text-danger">Remove Service?</h3>
                        <p className="text-xs text-secondary mb-4 leading-relaxed">
                            Are you sure you want to remove <strong className="text-text">{serviceToDelete.name}</strong> from your profile?
                        </p>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setServiceToDelete(null)}
                                disabled={deleteProviderService.isPending}
                                className="btn btn-outline btn-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDeleteService}
                                disabled={deleteProviderService.isPending}
                                className="btn btn-danger btn-sm flex items-center gap-1.5"
                                style={{ backgroundColor: '#ef4444', color: '#ffffff', borderColor: '#ef4444' }}
                            >
                                {deleteProviderService.isPending && (
                                    <i className="fas fa-spinner fa-spin text-xs"></i>
                                )}
                                <span>Remove Service</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <TopDemandedServicesModal
                isOpen={isTopDemandedModalOpen}
                onClose={() => setIsTopDemandedModalOpen(false)}
                onServiceAdded={() => {
                    refetchProviderServices();
                }}
                categories={catalogCategories.map((c) => ({ id: c.id, name: c.name }))}
            />
        </>
    );
};

export const TradeServices = React.memo(TradeServicesComponent);
