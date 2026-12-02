import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Skeleton from 'react-loading-skeleton';
import type { User } from '../../../../shared/types/Dtos';
import type { Address } from '../../../addresses';
import { useGetProviderPublicProfile } from '../../hooks/mutations/useGetProviderPublicProfile';
import type { ProviderPublicProfileData } from '../../services/nearbyProviders.service';
import { useProviderReviewsQuery } from '../../../reviews';
import { useAuthStore } from '../../../auth/stores/auth.store';
import { useSubscription } from '../../../subscription/hooks/useSubscription';
import './ProviderProfileView.css';

interface ProviderProfileViewProps {
    providerId?: string;
    initialProvider?: User | null;
    customerAddress?: Address | null;
    backLabel?: string;
    onBack?: () => void;
}

const WEEKDAYS_MAP = [
    { key: 'MONDAY', label: 'Monday', jsDay: 1 },
    { key: 'TUESDAY', label: 'Tuesday', jsDay: 2 },
    { key: 'WEDNESDAY', label: 'Wednesday', jsDay: 3 },
    { key: 'THURSDAY', label: 'Thursday', jsDay: 4 },
    { key: 'FRIDAY', label: 'Friday', jsDay: 5 },
    { key: 'SATURDAY', label: 'Saturday', jsDay: 6 },
    { key: 'SUNDAY', label: 'Sunday', jsDay: 0 }
];

export const ProviderProfileView: React.FC<ProviderProfileViewProps> = React.memo(({
    providerId,
    initialProvider,
    customerAddress,
    backLabel,
    onBack
}) => {
    const navigate = useNavigate();
    const location = useLocation();
    const currentUser = useAuthStore((s) => s.user);
    const { hasFeature, tier } = useSubscription();
    const isContactLocked = (!currentUser || currentUser?.role === 'CUSTOMER') && (tier === 'FREE' || !hasFeature("voice_video_calling"));

    const targetId = providerId || initialProvider?.id;
    const [profileData, setProfileData] = useState<ProviderPublicProfileData | null>(null);
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
    const { data: profileRes, isLoading: isQueryLoading } = useGetProviderPublicProfile(targetId);
    const { data: reviewsRes, isLoading: isLoadingReviews } = useProviderReviewsQuery(targetId, {
        page: 1,
        limit: 12
    });

    const averageRating = reviewsRes?.data?.averageRating ?? 0;
    const totalReviews = reviewsRes?.data?.totalReviews ?? 0;
    const bestReviews = useMemo(() => {
        const list = reviewsRes?.data?.reviews || [];
        return [...list]
            .sort((a, b) => b.rating - a.rating || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 6);
    }, [reviewsRes?.data?.reviews]);

    const state = location.state as { from?: string; returnUrl?: string } | null;
    const isFromChat = state?.from === 'chat' || Boolean(state?.returnUrl && (state.returnUrl.includes('messages') || state.returnUrl.includes('chat')));
    const isFromBooking = state?.from === 'booking' || Boolean(state?.returnUrl && (state.returnUrl.includes('/bookings') || state.returnUrl.includes('/my-bookings')));
    const isFromReviews = state?.from === 'reviews' || Boolean(state?.returnUrl && state.returnUrl.includes('/reviews'));
    const resolvedBackLabel = backLabel || (isFromChat ? 'Back to Chat' : isFromBooking ? 'Back to Booking' : isFromReviews ? 'Back to Reviews' : 'Back to Nearby Providers');

    const handleBack = () => {
        if (onBack) {
            onBack();
            return;
        }
        if (state?.returnUrl) {
            navigate(state.returnUrl);
        } else if (state?.from === 'chat') {
            navigate('/messages');
        } else if (window.history.state?.idx > 0) {
            navigate(-1);
        } else {
            navigate('/nearby-providers');
        }
    };

    useEffect(() => {
        if (profileRes?.data) {
            setProfileData(profileRes.data);
        }
    }, [profileRes]);

    const isLoading = isQueryLoading && !profileData;

    const activeProviderName = profileData?.name || initialProvider?.name || 'Provider';
    const profile = profileData?.provider_profile || initialProvider?.provider_profile;
    const providerAddress = typeof (profileData?.current_address_id || initialProvider?.current_address_id) === 'object'
        ? ((profileData?.current_address_id || initialProvider?.current_address_id) as Address | null)
        : null;

    const isKycApproved = profile?.kyc_status === 'APPROVED';
    const distance = profileData?.distance != null
        ? profileData.distance
        : (initialProvider as User & { distance?: number })?.distance;

    const avatarUrl = profile?.profile_image || `https://ui-avatars.com/api/?name=${encodeURIComponent(activeProviderName)}&background=FF7900&color=fff&size=240&bold=true`;

    const handleStartChat = () => {
        if (isContactLocked) {
            navigate("/subscription");
            return;
        }
        if (!targetId) return;
        navigate(`/messages?recipientId=${targetId}`, {
            state: { recipientId: targetId, providerId: targetId }
        });
    };

    const defaultSkills = [
        'Diagnostics & Repair',
        'Installation & Setup',
        'Preventive Maintenance',
        'Emergency Service',
        'Inspection & Testing'
    ];

    const skillsArray = profile?.skills
        ? profile.skills.split(',').map((s) => s.trim()).filter(Boolean)
        : defaultSkills;

    const todayJsDay = new Date().getDay();

    const formattedSchedule = useMemo(() => {
        const availList = profileData?.availability || [];
        return WEEKDAYS_MAP.map((dayItem) => {
            const slot = availList.find((s) => s.day_of_week === dayItem.key);
            const isToday = dayItem.jsDay === todayJsDay;
            return {
                dayName: dayItem.label,
                isToday,
                isOpen: Boolean(slot),
                timeRange: slot ? `${slot.start_time} - ${slot.end_time}` : 'Unavailable'
            };
        });
    }, [profileData?.availability, todayJsDay]);

    if (isLoading && !profileData) {
        return (
            <div className="provider-profile-view fade-in">
                <div className="provider-profile-nav-bar">
                    <button type="button" onClick={handleBack} className="provider-back-btn">
                        <i className="fas fa-arrow-left" />
                        <span>{resolvedBackLabel}</span>
                    </button>
                </div>

                <div className="provider-profile-hero-card">
                    <div className="provider-profile-banner" />
                    <div className="provider-profile-hero-content">
                        <div className="provider-profile-hero-left">
                            <div className="provider-profile-avatar-box">
                                <Skeleton circle width={140} height={140} />
                            </div>
                            <div className="provider-profile-hero-meta" style={{ minWidth: 280, flex: 1 }}>
                                <Skeleton width={260} height={36} style={{ marginBottom: 8 }} />
                                <Skeleton width={180} height={22} style={{ marginBottom: 12 }} />
                                <Skeleton width={320} height={28} borderRadius={9999} />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="provider-stats-grid">
                    <Skeleton height={90} borderRadius={16} />
                    <Skeleton height={90} borderRadius={16} />
                    <Skeleton height={90} borderRadius={16} />
                    <Skeleton height={90} borderRadius={16} />
                </div>

                <div className="provider-profile-layout">
                    <div className="provider-profile-main-col">
                        <Skeleton height={180} borderRadius={18} />
                        <Skeleton height={240} borderRadius={18} />
                        <Skeleton height={140} borderRadius={18} />
                    </div>
                    <div className="provider-profile-side-col">
                        <Skeleton height={180} borderRadius={18} />
                        <Skeleton height={320} borderRadius={18} />
                        <Skeleton height={140} borderRadius={18} />
                    </div>
                </div>
            </div>
        );
    }

    const servicesList = profileData?.services || [];

    return (
        <div className="provider-profile-view fade-in">
            <div className="provider-profile-nav-bar">
                <button type="button" onClick={handleBack} className="provider-back-btn">
                    <i className="fas fa-arrow-left" />
                    <span>{resolvedBackLabel}</span>
                </button>

                <div className="provider-profile-breadcrumb">
                    <span>{isFromChat ? 'Chat' : isFromBooking ? 'Booking' : isFromReviews ? 'Reviews' : 'Providers'}</span>
                    <i className="fas fa-chevron-right text-xs" />
                    <span className="crumb-active">{activeProviderName}</span>
                </div>
            </div>

            <div className="provider-profile-hero-card">
                <div className="provider-profile-banner">
                    <div className="provider-profile-banner-pattern" />
                </div>

                <div className="provider-profile-hero-content">
                    <div className="provider-profile-hero-left">
                        <div className="provider-profile-avatar-box">
                            <img
                                src={avatarUrl}
                                alt={activeProviderName}
                                className="provider-profile-avatar-img"
                            />
                            {isKycApproved && (
                                <span className="provider-profile-verified-badge" title="Government ID Verified Pro">
                                    <i className="fas fa-check" />
                                </span>
                            )}
                        </div>

                        <div className="provider-profile-hero-meta">
                            <h1 className="provider-profile-hero-name">{activeProviderName}</h1>
                            <div className="provider-profile-hero-business">
                                <i className="fas fa-briefcase" />
                                <span>{profile?.business_name || 'Independent Specialist'}</span>
                            </div>

                            <div className="provider-profile-badges-row">
                                {Boolean((profileData as { isVerifiedPro?: boolean } | null)?.isVerifiedPro) && (
                                    <span className="profile-pill-badge verified-pro" style={{ background: 'linear-gradient(135deg, rgba(255, 121, 0, 0.15) 0%, rgba(245, 158, 11, 0.2) 100%)', color: '#ff7900', borderColor: 'rgba(255, 121, 0, 0.4)' }}>
                                        <i className="fas fa-certificate" />
                                        <span>Verified Pro</span>
                                    </span>
                                )}

                                {isKycApproved && (
                                    <span className="profile-pill-badge verified">
                                        <i className="fas fa-shield-halved" />
                                        <span>KYC Verified Pro</span>
                                    </span>
                                )}

                                {profile?.service_radius_km && (
                                    <span className="profile-pill-badge coverage">
                                        <i className="fas fa-route" />
                                        <span>{profile.service_radius_km} km Service Radius</span>
                                    </span>
                                )}

                                {distance != null && (
                                    <span className="profile-pill-badge distance">
                                        <i className="fas fa-location-crosshairs" />
                                        <span>{distance} km away</span>
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="provider-profile-hero-actions">
                        <button
                            type="button"
                            onClick={handleStartChat}
                            className={`provider-profile-btn-primary ${isContactLocked ? 'is-locked' : ''}`}
                            title={isContactLocked ? "Plus or Premium subscription required to message specialists directly" : "Send direct message"}
                        >
                            <i className={isContactLocked ? "fas fa-lock" : "fas fa-comment-dots"} />
                            <span>Message</span>
                            {isContactLocked && (
                                <span className="provider-btn-lock-pill">
                                    <i className="fas fa-lock" /> Locked
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <div className="provider-stats-grid">
                <div className="provider-stat-card">
                    <div className="provider-stat-icon-wrap">
                        <i className="fas fa-check-double" />
                    </div>
                    <div className="provider-stat-data">
                        <span className="provider-stat-num">{profile?.completed_jobs ?? 0}</span>
                        <span className="provider-stat-lbl">Jobs Completed</span>
                    </div>
                </div>

                <div className="provider-stat-card">
                    <div className="provider-stat-icon-wrap">
                        <i className="fas fa-medal" />
                    </div>
                    <div className="provider-stat-data">
                        <span className="provider-stat-num">{profile?.experience || 'Experienced'}</span>
                        <span className="provider-stat-lbl">Experience</span>
                    </div>
                </div>

                <div className="provider-stat-card">
                    <div className="provider-stat-icon-wrap">
                        <i className="fas fa-compass" />
                    </div>
                    <div className="provider-stat-data">
                        <span className="provider-stat-num">
                            {profile?.service_radius_km ? `${profile.service_radius_km} km` : 'Local Area'}
                        </span>
                        <span className="provider-stat-lbl">Operating Radius</span>
                    </div>
                </div>

                <div className="provider-stat-card">
                    <div className="provider-stat-icon-wrap">
                        <i className="fas fa-circle-check" />
                    </div>
                    <div className="provider-stat-data">
                        <span className="provider-stat-num" style={{ fontSize: '1.15rem', color: '#10B981' }}>
                            {profileData?.status === 'ACTIVE' || initialProvider?.status === 'ACTIVE' ? 'Verified Active' : 'Available'}
                        </span>
                        <span className="provider-stat-lbl">Platform Status</span>
                    </div>
                </div>
            </div>

            <div className="provider-profile-layout">
                <div className="provider-profile-main-col">
                    <div className="provider-info-card">
                        <div className="provider-info-header">
                            <div className="provider-info-header-title">
                                <i className="fas fa-user" />
                                <h3>About the Specialist</h3>
                            </div>
                        </div>
                        <p className="provider-bio-paragraph">
                            {profile?.bio || `${activeProviderName} is a verified professional specialist offering dependable local services with certified expertise and direct transparent pricing.`}
                        </p>
                    </div>

                    <div className={`provider-info-card ${isContactLocked ? 'is-locked-card' : ''}`}>
                        <div className="provider-info-header">
                            <div className="provider-info-header-title">
                                <i className="fas fa-layer-group" />
                                <h3>Specialist Offered Services</h3>
                            </div>
                            {isContactLocked ? (
                                <span className="provider-contact-lock-badge" title="Subscription required">
                                    <i className="fas fa-lock" /> Locked
                                </span>
                            ) : (
                                <span className="text-xs font-semibold text-secondary">
                                    {servicesList.length} services available
                                </span>
                            )}
                        </div>

                        {isContactLocked ? (
                            <div className="ppv-card-locked-body">
                                <div className="ppv-card-blurred-content">
                                    <div className="ppv-cat-accordion is-open">
                                        <div className="ppv-cat-accordion-body">
                                            <div className="provider-services-grid">
                                                <div className="provider-service-card-item">
                                                    <h4 className="provider-service-item-title">Custom Trade Diagnostic & Service</h4>
                                                    <p className="provider-service-item-desc">Comprehensive on-site inspection, diagnostics, and transparent quotes.</p>
                                                </div>
                                                <div className="provider-service-card-item">
                                                    <h4 className="provider-service-item-title">Installation & Preventive Maintenance</h4>
                                                    <p className="provider-service-item-desc">Certified technician delivery with verified parts and work warranty.</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div
                                    className="ppv-card-lock-overlay"
                                    onClick={() => {
                                        navigate("/subscription");
                                    }}
                                    role="button"
                                    tabIndex={0}
                                    title="Click to view subscription plans"
                                >
                                    <div className="ppv-card-lock-emblem">
                                        <i className="fas fa-lock" />
                                    </div>
                                    <h4 className="ppv-card-lock-title">Specialist Services Locked</h4>
                                    <p className="ppv-card-lock-desc">
                                        Upgrade to Plus or Premium to explore all detailed service offerings, pricing, and catalog packages.
                                    </p>
                                    <button
                                        type="button"
                                        className="ppv-card-lock-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate("/subscription");
                                        }}
                                    >
                                        <span>Upgrade to Unlock</span>
                                        <i className="fas fa-arrow-right" />
                                    </button>
                                </div>
                            </div>
                        ) : servicesList.length > 0 ? (
                            <div className="ppv-cat-accordion-list">
                                {Array.from(
                                    servicesList.reduce((map, item) => {
                                        const catName = item.service?.category?.name?.trim() || 'Other Services';
                                        const arr = map.get(catName) || [];
                                        arr.push(item);
                                        map.set(catName, arr);
                                        return map;
                                    }, new Map<string, typeof servicesList>())
                                ).map(([categoryName, items]) => {
                                    const isOpen = Boolean(expandedCategories[categoryName]);
                                    return (
                                        <div key={categoryName} className={`ppv-cat-accordion ${isOpen ? 'is-open' : ''}`}>
                                            <button
                                                type="button"
                                                className="ppv-cat-accordion-trigger"
                                                onClick={() =>
                                                    setExpandedCategories((prev) => ({
                                                        ...prev,
                                                        [categoryName]: !prev[categoryName]
                                                    }))
                                                }
                                                aria-expanded={isOpen}
                                            >
                                                <div className="ppv-cat-accordion-left">
                                                    <div className="ppv-cat-accordion-icon">
                                                        <i className="fas fa-tag" />
                                                    </div>
                                                    <div className="ppv-cat-accordion-meta">
                                                        <span className="ppv-cat-accordion-name">{categoryName}</span>
                                                        <span className="ppv-cat-accordion-count">
                                                            {items.length} {items.length === 1 ? 'service' : 'services'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <i className={`fas fa-chevron-down ppv-cat-accordion-chevron ${isOpen ? 'rotate' : ''}`} />
                                            </button>
                                            <div className={`ppv-cat-accordion-collapse ${isOpen ? 'is-open' : ''}`}>
                                                <div className="ppv-cat-accordion-inner">
                                                    <div className="ppv-cat-accordion-body">
                                                        <div className="provider-services-grid">
                                                            {items.map((item) => (
                                                                <div key={item.id} className="provider-service-card-item">
                                                                    <h4 className="provider-service-item-title">
                                                                        {item.service?.name || 'Professional Service'}
                                                                    </h4>
                                                                    <p className="provider-service-item-desc">
                                                                        {item.service?.description || 'Custom quotes and on-demand scheduling provided.'}
                                                                    </p>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-secondary text-sm mb-0">
                                This specialist is available for custom quote requests across their core trade.
                            </p>
                        )}
                    </div>

                    <div className="provider-info-card">
                        <div className="provider-info-header">
                            <div className="provider-info-header-title">
                                <i className="fas fa-tools" />
                                <h3>Specializations & Skills</h3>
                            </div>
                        </div>
                        <div className="provider-skills-chips">
                            {skillsArray.map((skill, index) => (
                                <span key={index} className="provider-skill-pill">
                                    <i className="fas fa-check-circle text-xs" style={{ color: '#FF7900' }} />
                                    <span>{skill}</span>
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="provider-info-card">
                        <div className="provider-info-header">
                            <div className="provider-info-header-title">
                                <i className="fas fa-star" />
                                <h3>Top Customer Reviews</h3>
                            </div>
                            {totalReviews > 0 && (
                                <span className="ppv-rating-pill">
                                    <i className="fas fa-star" />
                                    <span>{averageRating.toFixed(1)} · {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}</span>
                                </span>
                            )}
                        </div>
                        {isLoadingReviews ? (
                            <div className="ppv-reviews-grid">
                                {Array.from({ length: 2 }).map((_, idx) => (
                                    <div key={`ppv-rev-skel-${idx}`} className="ppv-review-card">
                                        <div className="ppv-review-head">
                                            <Skeleton circle width={36} height={36} />
                                            <div style={{ flex: 1 }}>
                                                <Skeleton width="55%" height={14} />
                                                <Skeleton width="35%" height={11} />
                                            </div>
                                        </div>
                                        <Skeleton width="45%" height={14} style={{ marginBottom: 6 }} />
                                        <Skeleton count={2} height={12} />
                                    </div>
                                ))}
                            </div>
                        ) : bestReviews.length > 0 ? (
                            <div className="ppv-reviews-grid">
                                {bestReviews.map((review) => {
                                    const customerName = review.customerName || 'Customer';
                                    const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(customerName)}&background=0f172a&color=fff&size=120&bold=true`;
                                    return (
                                        <div key={review.id} className="ppv-modern-review-card">
                                            <div className="ppv-modern-review-top">
                                                <img
                                                    src={review.customerAvatar || fallbackAvatar}
                                                    alt={customerName}
                                                    className="ppv-modern-review-avatar"
                                                    onError={(e) => {
                                                        (e.currentTarget as HTMLImageElement).src = fallbackAvatar;
                                                    }}
                                                />
                                                <div className="ppv-modern-review-meta">
                                                    <div className="ppv-modern-review-name" title={customerName}>
                                                        {customerName}
                                                    </div>
                                                    <div className="ppv-modern-review-rating">
                                                        <span className="ppv-modern-review-score">
                                                            {review.rating.toFixed(1)}
                                                        </span>
                                                        <div className="ppv-modern-review-stars">
                                                            {[1, 2, 3, 4, 5].map((star) => (
                                                                <i
                                                                    key={star}
                                                                    className={`fa${star <= Math.round(review.rating) ? 's' : 'r'} fa-star`}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                                <i className="fas fa-quote-right ppv-modern-review-quote" aria-hidden="true" />
                                            </div>
                                            <p className="ppv-modern-review-text" title={review.comment}>
                                                {review.comment}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-secondary text-sm mb-0">
                                No customer reviews yet for {activeProviderName}.
                            </p>
                        )}
                    </div>

                    <div className="provider-info-card">
                        <div className="provider-info-header">
                            <div className="provider-info-header-title">
                                <i className="fas fa-list-check" />
                                <h3>How Working Together Works</h3>
                            </div>
                        </div>
                        <div className="provider-steps-grid">
                            <div className="provider-step-item">
                                <div className="provider-step-num">1</div>
                                <div className="provider-step-content">
                                    <h4>Submit Request</h4>
                                    <p>Describe your job requirements and schedule.</p>
                                </div>
                            </div>
                            <div className="provider-step-item">
                                <div className="provider-step-num">2</div>
                                <div className="provider-step-content">
                                    <h4>Get Direct Bid</h4>
                                    <p>Review quotes and chat directly with {activeProviderName}.</p>
                                </div>
                            </div>
                            <div className="provider-step-item">
                                <div className="provider-step-num">3</div>
                                <div className="provider-step-content">
                                    <h4>Service Delivered</h4>
                                    <p>Specialist arrives and completes the work with care.</p>
                                </div>
                            </div>
                            <div className="provider-step-item">
                                <div className="provider-step-num">4</div>
                                <div className="provider-step-content">
                                    <h4>Review & Pay</h4>
                                    <p>Release payment only when you are 100% satisfied.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="provider-profile-side-col">
                    <div className={`provider-info-card ${isContactLocked ? 'is-locked-card' : ''}`}>
                        <div className="provider-info-header">
                            <div className="provider-info-header-title">
                                <i className="fas fa-calendar-week" />
                                <h3>Weekly Working Hours</h3>
                            </div>
                            {isContactLocked && (
                                <span className="provider-contact-lock-badge" title="Subscription required">
                                    <i className="fas fa-lock" /> Locked
                                </span>
                            )}
                        </div>

                        {isContactLocked ? (
                            <div className="ppv-card-locked-body">
                                <div className="ppv-card-blurred-content">
                                    <div className="provider-schedule-list">
                                        <div className="schedule-day-row">
                                            <div className="schedule-day-name-box"><span>Monday</span></div>
                                            <div className="schedule-time-badge"><span>09:00 - 18:00</span></div>
                                        </div>
                                        <div className="schedule-day-row">
                                            <div className="schedule-day-name-box"><span>Tuesday</span></div>
                                            <div className="schedule-time-badge"><span>09:00 - 18:00</span></div>
                                        </div>
                                        <div className="schedule-day-row">
                                            <div className="schedule-day-name-box"><span>Wednesday</span></div>
                                            <div className="schedule-time-badge"><span>09:00 - 18:00</span></div>
                                        </div>
                                    </div>
                                </div>
                                <div
                                    className="ppv-card-lock-overlay"
                                    onClick={() => {
                                        navigate("/subscription");
                                    }}
                                    role="button"
                                    tabIndex={0}
                                    title="Click to view subscription plans"
                                >
                                    <div className="ppv-card-lock-emblem">
                                        <i className="fas fa-lock" />
                                    </div>
                                    <h4 className="ppv-card-lock-title">Working Hours Locked</h4>
                                    <p className="ppv-card-lock-desc">
                                        Upgrade to Plus or Premium to view specialist weekly availability and direct schedule booking.
                                    </p>
                                    <button
                                        type="button"
                                        className="ppv-card-lock-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate("/subscription");
                                        }}
                                    >
                                        <span>Upgrade to Unlock</span>
                                        <i className="fas fa-arrow-right" />
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="provider-schedule-list">
                                {formattedSchedule.map((sched, idx) => (
                                    <div key={idx} className={`schedule-day-row ${sched.isToday ? 'is-today' : ''}`}>
                                        <div className="schedule-day-name-box">
                                            <span>{sched.dayName}</span>
                                            {sched.isToday && <span className="schedule-today-tag">Today</span>}
                                        </div>
                                        <div className={`schedule-time-badge ${!sched.isOpen ? 'is-closed' : ''}`}>
                                            {sched.isOpen ? (
                                                <>
                                                    <i className="fas fa-clock text-xs" style={{ color: '#10B981' }} />
                                                    <span>{sched.timeRange}</span>
                                                </>
                                            ) : (
                                                <span>Unavailable</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="provider-info-card">
                        <div className="provider-info-header">
                            <div className="provider-info-header-title">
                                <i className="fas fa-map-location-dot" />
                                <h3>Operating Coverage</h3>
                            </div>
                        </div>
                        <div className="provider-coverage-box">
                            <div className="coverage-item">
                                <i className="fas fa-location-dot" />
                                <div>
                                    <div className="coverage-item-title">Base City & Area</div>
                                    <div className="coverage-item-desc">
                                        {providerAddress
                                            ? `${providerAddress.area ? `${providerAddress.area}, ` : ''}${providerAddress.city}, ${providerAddress.state}`
                                            : 'Location details available on request'}
                                    </div>
                                </div>
                            </div>

                            <div className="coverage-item">
                                <i className="fas fa-route" />
                                <div>
                                    <div className="coverage-item-title">Operating Radius</div>
                                    <div className="coverage-item-desc">
                                        Within {profile?.service_radius_km ?? 20} km
                                    </div>
                                </div>
                            </div>

                            {customerAddress && (
                                <div className="coverage-highlight-banner">
                                    <i className="fas fa-shield-heart" />
                                    <span>
                                        Mutual coverage confirmed: You and this provider are within range.
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className={`provider-info-card ${isContactLocked ? 'is-locked-card' : ''}`}>
                        <div className="provider-info-header">
                            <div className="provider-info-header-title">
                                <i className="fas fa-address-card" />
                                <h3>Contact Details</h3>
                            </div>
                            {isContactLocked && (
                                <span className="provider-contact-lock-badge" title="Subscription required">
                                    <i className="fas fa-lock" /> Locked
                                </span>
                            )}
                        </div>

                        {isContactLocked ? (
                            <div className="ppv-card-locked-body">
                                <div className="ppv-card-blurred-content">
                                    <div className="provider-contact-list">
                                        <div className="contact-row">
                                            <i className="fas fa-envelope" />
                                            <span>contact••••••@••••••.com</span>
                                        </div>
                                        <div className="contact-row">
                                            <i className="fas fa-phone" />
                                            <span>+91 ••••• •••••</span>
                                        </div>
                                    </div>
                                </div>
                                <div
                                    className="ppv-card-lock-overlay"
                                    onClick={() => {
                                        navigate("/subscription");
                                    }}
                                    role="button"
                                    tabIndex={0}
                                    title="Click to view subscription plans"
                                >
                                    <div className="ppv-card-lock-emblem">
                                        <i className="fas fa-lock" />
                                    </div>
                                    <h4 className="ppv-card-lock-title">Direct Contact Locked</h4>
                                    <p className="ppv-card-lock-desc">
                                        Upgrade to Plus or Premium to unlock phone & email, or use in-app messaging below.
                                    </p>
                                    <button
                                        type="button"
                                        className="ppv-card-lock-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate("/subscription");
                                        }}
                                    >
                                        <span>Upgrade to Unlock</span>
                                        <i className="fas fa-arrow-right" />
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="provider-contact-list">
                                {(profileData?.email || initialProvider?.email) && (
                                    <div className="contact-row" title={profileData?.email || initialProvider?.email}>
                                        <i className="fas fa-envelope" />
                                        <span className="text-truncate">{profileData?.email || initialProvider?.email}</span>
                                    </div>
                                )}

                                {(profileData?.phone || initialProvider?.phone) && (
                                    <div className="contact-row">
                                        <i className="fas fa-phone" />
                                        <span>{profileData?.phone || initialProvider?.phone}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="provider-cta-banner">
                <div className="provider-cta-info">
                    <h3>Ready to work with {activeProviderName}?</h3>
                    <p>Message {activeProviderName} directly to discuss requirements and schedule service.</p>
                </div>
                <div className="provider-cta-actions">
                    <button
                        type="button"
                        onClick={handleStartChat}
                        className={`provider-profile-btn-primary ${isContactLocked ? 'is-locked' : ''}`}
                        title={isContactLocked ? "Plus or Premium subscription required to message specialists directly" : "Send direct message"}
                    >
                        <i className={isContactLocked ? "fas fa-lock" : "fas fa-comment-dots"} />
                        <span>Send Message</span>
                        {isContactLocked && (
                            <span className="provider-btn-lock-pill">
                                <i className="fas fa-lock" /> Locked
                            </span>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
});
