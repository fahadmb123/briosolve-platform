import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { useSubscription } from '../../subscription';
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

const getServiceImageUrl = (image?: string | null, catImage?: string | null): string | null => {
    const target = image || catImage;
    if (!target) return null;
    if (target.startsWith('http://') || target.startsWith('https://') || target.startsWith('blob:')) {
        return target;
    }
    const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    return `${apiBase.replace(/\/$/, '')}/${target.replace(/^\//, '')}`;
};

const getCategoryIcon = (categoryName?: string): string => {
    const name = (categoryName || '').toLowerCase();
    if (name.includes('plumb')) return 'fa-faucet';
    if (name.includes('electr')) return 'fa-bolt';
    if (name.includes('clean')) return 'fa-broom';
    if (name.includes('paint')) return 'fa-paint-roller';
    if (name.includes('carpenter') || name.includes('wood')) return 'fa-hammer';
    if (name.includes('appliance') || name.includes('ac') || name.includes('repair')) return 'fa-tools';
    if (name.includes('garden') || name.includes('lawn')) return 'fa-leaf';
    if (name.includes('pest')) return 'fa-bug';
    if (name.includes('auto') || name.includes('mechanic')) return 'fa-car';
    return 'fa-wrench';
};

const TradeServiceCard: React.FC<{
    item: PopulatedProviderService;
    categoryName: string;
    onDelete: () => void;
    isDeleting: boolean;
}> = ({ item, categoryName, onDelete, isDeleting }) => {
    const [imgError, setImgError] = useState(false);
    const serviceName = item.service?.name || 'Service';
    const description = item.service?.description || 'Professional service delivered by verified trade specialist.';
    const rawImageUrl = item.service?.image || item.service?.category?.image;
    const imageUrl = useMemo(() => getServiceImageUrl(rawImageUrl), [rawImageUrl]);
    const iconClass = useMemo(() => getCategoryIcon(categoryName), [categoryName]);
    const hasValidImage = Boolean(imageUrl && !imgError);

    const isServiceInactive = item.service?.status !== 'ACTIVE';
    const isCategoryInactive = item.service?.category?.status !== 'ACTIVE';
    const isInactive = isServiceInactive || isCategoryInactive;

    return (
        <div className="profile-service-card">
            <div className="profile-service-card-media">
                {hasValidImage ? (
                    <img
                        src={imageUrl!}
                        alt={serviceName}
                        onError={() => setImgError(true)}
                        className="profile-service-card-img"
                        loading="lazy"
                    />
                ) : (
                    <div className="profile-service-card-placeholder">
                        <div className="profile-service-placeholder-icon">
                            <i className={`fas ${iconClass}`}></i>
                        </div>
                    </div>
                )}
                <div className="profile-service-media-overlay" />
                <span className="profile-service-category-badge" title={categoryName}>
                    {categoryName}
                </span>
                <span className={`profile-service-status-pill ${isInactive ? 'inactive' : ''}`}>
                    <i className={`fas ${isInactive ? 'fa-clock' : 'fa-check-circle'} mr-1`}></i>
                    {isInactive ? 'Inactive' : 'Active'}
                </span>
                <button
                    type="button"
                    onClick={onDelete}
                    disabled={isDeleting}
                    className="trade-service-delete-btn"
                    title="Remove Service"
                >
                    <i className="fas fa-trash-alt"></i>
                </button>
            </div>

            <div className="profile-service-card-body">
                <h4 className="profile-service-card-title" title={serviceName}>
                    {serviceName}
                </h4>
                <p className="profile-service-card-desc" title={description}>
                    {description}
                </p>
            </div>
        </div>
    );
};

const TradeServicesComponent: React.FC<TradeServicesProps> = ({ onServicesChange }) => {
    const navigate = useNavigate();
    const { data: categoriesRes, isLoading: isLoadingCategories } = useGetCategoriesService({ page: 1, limit: 100, filter: 'ACTIVE' });
    const { data: providerServicesRes, isLoading: isLoadingProviderServices, refetch: refetchProviderServices } = useGetProviderServices();
    const { getLimit, tier } = useSubscription();
    const isTopDemandedLocked = tier === 'FREE';
    const servicesLimit = getLimit('provider_services_limit') || 3;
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
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

    const toggleCategory = useCallback((categoryId: string) => {
        setExpandedCategories((prev) => ({
            ...prev,
            [categoryId]: prev[categoryId] !== undefined ? !prev[categoryId] : false
        }));
    }, []);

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
        if (servicesLimit !== -1 && providerServices.length >= servicesLimit) {
            toast.error(`Service limit reached (${servicesLimit}/${servicesLimit}). Upgrade to Pro or Premium to list more services.`);
            return;
        }
        setSelectedServiceIds([]);
        setIsAddCategoryModalOpen(true);
    }, [servicesLimit, providerServices.length]);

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

        if (servicesLimit !== -1 && providerServices.length + selectedServiceIds.length > servicesLimit) {
            toast.error(`Your plan allows up to ${servicesLimit} services. You currently have ${providerServices.length}. Upgrade your subscription to add more services.`);
            return;
        }

        addProviderServices.mutate(selectedServiceIds, {
            onSuccess: (res) => {
                setProviderServices(res.data || []);
                setIsAddCategoryModalOpen(false);
                setSelectedServiceIds([]);
                toast.success('Categories and services added successfully');
                useAuthStore.getState().fetchUser();
            },
            onError: (err: { response?: { data?: { message?: string } }; message?: string }) => {
                toast.error(err?.response?.data?.message || err?.message || 'Failed to add services');
            }
        });
    }, [selectedServiceIds, addProviderServices, servicesLimit, providerServices.length]);

    const handleOpenAddServiceModal = useCallback((cat: { id: string; name: string }) => {
        if (servicesLimit !== -1 && providerServices.length >= servicesLimit) {
            toast.error(`Service limit reached (${servicesLimit}/${servicesLimit}). Upgrade to Pro or Premium to list more services.`);
            return;
        }
        setServiceModalCategory(cat);
        setSelectedServiceIdsToAdd([]);
    }, [servicesLimit, providerServices.length]);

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

        if (servicesLimit !== -1 && providerServices.length + selectedServiceIdsToAdd.length > servicesLimit) {
            toast.error(`Your plan allows up to ${servicesLimit} services. You currently have ${providerServices.length}. Upgrade your subscription to add more services.`);
            return;
        }

        addProviderServices.mutate(selectedServiceIdsToAdd, {
            onSuccess: (res) => {
                setProviderServices(res.data || []);
                setServiceModalCategory(null);
                setSelectedServiceIdsToAdd([]);
                toast.success('Services added successfully');
                useAuthStore.getState().fetchUser();
            },
            onError: (err: { response?: { data?: { message?: string } }; message?: string }) => {
                toast.error(err?.response?.data?.message || err?.message || 'Failed to add services');
            }
        });
    }, [serviceModalCategory, selectedServiceIdsToAdd, addProviderServices, servicesLimit, providerServices.length]);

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
                                <>
                                    <span className={`badge badge-${activeServicesCount > 0 ? 'success' : 'warning'} text-xs font-semibold px-2 py-0.5`}>
                                        {activeServicesCount > 0
                                            ? `${activeServicesCount} Active`
                                            : (providerServices.length > 0 ? 'Inactive' : 'Action Required')}
                                    </span>
                                    <span className="badge text-xs font-semibold px-2 py-0.5" style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1' }}>
                                        <i className="fas fa-layer-group mr-1 text-primary"></i>
                                        {providerServices.length} / {servicesLimit === -1 ? 'Unlimited' : `${servicesLimit} Services`}
                                    </span>
                                </>
                            )}
                        </div>
                        <p className="text-xs text-secondary mb-0">
                            Customize your specialized trade categories and the services you provide.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                if (isTopDemandedLocked) {
                                    navigate('/provider/subscription');
                                    return;
                                }
                                setIsTopDemandedModalOpen(true);
                            }}
                            className={`btn btn-outline btn-sm flex items-center gap-1.5 ${isTopDemandedLocked ? 'trade-services-locked-btn' : ''}`}
                            style={{
                                borderColor: isTopDemandedLocked ? 'rgba(255, 121, 0, 0.45)' : 'rgba(255, 121, 0, 0.35)',
                                color: '#FF7900',
                                backgroundColor: isTopDemandedLocked ? 'rgba(255, 121, 0, 0.08)' : 'rgba(255, 121, 0, 0.05)'
                            }}
                            title={isTopDemandedLocked ? "AI Top Demanded Services insights require Pro or Premium subscription. Click to upgrade." : "View Top Demanded Services"}
                        >
                            <i className={`fas ${isTopDemandedLocked ? 'fa-lock' : 'fa-bolt'} text-warning`}></i>
                            <span>Top Demanded</span>
                            {isTopDemandedLocked && (
                                <span className="trade-services-lock-tag">
                                    <i className="fas fa-lock text-xs"></i> Locked
                                </span>
                            )}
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
                            src="/images/no-data-found-logo.png"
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
                    <div className="profile-cat-accordion-list my-2">
                        {groupedCategories.map(({ category, services }) => {
                            const isOpen = expandedCategories[category.id] !== false;
                            return (
                                <div
                                    key={category.id}
                                    className={`profile-cat-accordion ${isOpen ? 'is-open' : ''}`}
                                >
                                    <div
                                        className="profile-cat-accordion-trigger"
                                        onClick={() => toggleCategory(category.id)}
                                        role="button"
                                        tabIndex={0}
                                        aria-expanded={isOpen}
                                    >
                                        <div className="profile-cat-accordion-left">
                                            <div className="profile-cat-accordion-icon">
                                                <i className={`fas ${getCategoryIcon(category.name)}`}></i>
                                            </div>
                                            <div className="profile-cat-accordion-meta">
                                                <div className="flex items-center gap-2">
                                                    <span className="profile-cat-accordion-name capitalize">
                                                        {category.name}
                                                    </span>
                                                    {category.status !== 'ACTIVE' && (
                                                        <span className="badge badge-warning text-xs px-2 py-0.5 font-medium">
                                                            Inactive
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="profile-cat-accordion-count">
                                                    {services.length} {services.length === 1 ? 'service' : 'services'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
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
                                            <button
                                                type="button"
                                                onClick={() => toggleCategory(category.id)}
                                                className="p-1.5 text-secondary hover:text-text bg-transparent border-0 cursor-pointer"
                                                aria-label="Toggle category"
                                            >
                                                <i className={`fas fa-chevron-down profile-cat-accordion-chevron ${isOpen ? 'rotate' : ''}`}></i>
                                            </button>
                                        </div>
                                    </div>

                                    <div className={`profile-cat-accordion-collapse ${isOpen ? 'is-open' : ''}`}>
                                        <div className="profile-cat-accordion-inner">
                                            <div className="profile-cat-accordion-body">
                                                {services.length === 0 ? (
                                                    <div className="text-center py-6 text-xs text-secondary">
                                                        No services added to this category yet. Click &quot;+ Add Service&quot; above.
                                                    </div>
                                                ) : (
                                                    <div className="profile-services-grid">
                                                        {services.map((item) => (
                                                            <TradeServiceCard
                                                                key={item.id || item.service_id}
                                                                item={item}
                                                                categoryName={category.name}
                                                                onDelete={() => setServiceToDelete({ id: item.id || item.service_id, name: item.service?.name || 'this service' })}
                                                                isDeleting={deleteProviderService.isPending}
                                                            />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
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
                existingServiceIds={providerServices.map((ps) => ps.service_id || ps.service?.id).filter(Boolean) as string[]}
            />
        </>
    );
};

export const TradeServices = React.memo(TradeServicesComponent);
