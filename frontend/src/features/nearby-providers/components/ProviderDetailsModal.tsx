import React from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import type { User } from '../../../shared/types/Dtos';
import type { Address } from '../../addresses';
import type { ProviderPublicProfileData } from '../services/nearbyProviders.service';
import { useAuthStore } from '../../auth/stores/auth.store';
import { useSubscription } from '../../subscription/hooks/useSubscription';

interface ProviderDetailsModalProps {
    provider: (User | ProviderPublicProfileData) | null;
    onClose: () => void;
    onChat?: () => void;
    onViewFullProfile?: () => void;
}

export const ProviderDetailsModal: React.FC<ProviderDetailsModalProps> = React.memo(({ provider, onClose, onChat, onViewFullProfile }) => {
    if (!provider) return null;

    const navigate = useNavigate();
    const currentUser = useAuthStore((s) => s.user);
    const { hasFeature, tier } = useSubscription();
    const isContactLocked = currentUser?.role === 'CUSTOMER' && (tier === 'FREE' || !hasFeature("voice_video_calling"));

    const profile = provider.provider_profile;
    const address = typeof provider.current_address_id === 'object' ? (provider.current_address_id as Address | null) : null;
    const locationDisplay = address ? `${address.area}, ${address.city}, ${address.state}` : typeof provider.current_address_id === 'string' ? provider.current_address_id : 'Location on request';
    const isKycApproved = profile?.kyc_status === 'APPROVED';

    return (
        <div className="modal-overlay" style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0,0,0,0.6)',
            zIndex: 1050,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
        }}>
            <div className="card fade-in" style={{ maxWidth: '560px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
                <div className="flex items-center justify-between pb-4 border-bottom mb-4">
                    <h2 className="h5 mb-0">Provider Details</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-icon"
                        aria-label="Close"
                    >
                        <i className="fas fa-times" />
                    </button>
                </div>

                <div className="flex items-center gap-4 mb-5">
                    <img
                        src={profile?.profile_image || `https://ui-avatars.com/api/?name=${encodeURIComponent(provider.name)}&background=FF7900&color=fff&size=160&bold=true`}
                        alt={provider.name}
                        className="rounded-full object-cover"
                        style={{ width: '68px', height: '68px', border: '3px solid var(--border)' }}
                    />
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="h6 mb-0 font-bold">{profile?.business_name || provider.name}</h3>
                            {isKycApproved && (
                                <span className="badge badge-success text-xs font-semibold">
                                    <i className="fas fa-check-circle mr-1" />
                                    Verified
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-secondary mb-1">{provider.name}</p>
                        <div className="flex items-center gap-2 text-xs">
                            <span className="text-secondary">
                                <i className="fas fa-briefcase text-primary mr-1" />
                                {profile?.experience || 'Experienced'}
                            </span>
                            <span>•</span>
                            <span className="text-secondary">
                                <i className="fas fa-check-circle text-success mr-1" />
                                {profile?.completed_jobs ?? 0} jobs completed
                            </span>
                        </div>
                    </div>
                </div>

                {profile?.bio && (
                    <div className="mb-4">
                        <label className="text-xs font-semibold text-secondary uppercase tracking-wider block mb-1">About</label>
                        <p className="text-sm text-text leading-relaxed bg-surface p-3 rounded border">
                            {profile.bio}
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    <div className="p-3 bg-surface rounded border">
                        <span className="text-xs text-secondary block mb-1">
                            <i className="fas fa-map-marked-alt text-primary mr-1" />
                            Location
                        </span>
                        <span className="text-sm font-medium text-text">
                            {locationDisplay}
                        </span>
                    </div>

                    <div className="p-3 bg-surface rounded border">
                        <span className="text-xs text-secondary block mb-1">
                            <i className="fas fa-route text-primary mr-1" />
                            Service Coverage
                        </span>
                        <span className="text-sm font-medium text-text">
                            {profile?.service_radius_km ? `Within ${profile.service_radius_km} km` : 'Local Area'}
                        </span>
                    </div>

                    {isContactLocked ? (
                        <div
                            className="p-3 bg-surface rounded border sm:col-span-2 cursor-pointer"
                            style={{ position: 'relative', overflow: 'hidden', minHeight: '68px' }}
                            onClick={() => {
                                toast.error("Direct phone & email access is reserved for Plus and Premium subscribers. Upgrade to view contact info.");
                                navigate("/subscription");
                            }}
                            role="button"
                            tabIndex={0}
                            title="Click to view subscription plans"
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    navigate("/subscription");
                                }
                            }}
                        >
                            <div style={{ filter: 'blur(4px)', opacity: 0.5, userSelect: 'none' }}>
                                <span className="text-xs text-secondary block mb-1">
                                    <i className="fas fa-lock text-primary mr-1" />
                                    Contact & Email
                                </span>
                                <span className="text-sm font-medium text-text">
                                    contact••••••@••••••.com · +91 ••••• •••••
                                </span>
                            </div>
                            <div style={{
                                position: 'absolute',
                                inset: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                background: 'rgba(255, 121, 0, 0.08)',
                                color: '#FF7900',
                                fontWeight: 700,
                                fontSize: '0.85rem'
                            }}>
                                <i className="fas fa-lock" />
                                <span>Contact Details Locked (Plus/Premium)</span>
                            </div>
                        </div>
                    ) : (
                        <>
                            {provider.email && (
                                <div className="p-3 bg-surface rounded border">
                                    <span className="text-xs text-secondary block mb-1">
                                        <i className="fas fa-envelope text-primary mr-1" />
                                        Email
                                    </span>
                                    <span className="text-sm font-medium text-text text-truncate block">
                                        {provider.email}
                                    </span>
                                </div>
                            )}

                            {provider.phone && (
                                <div className="p-3 bg-surface rounded border">
                                    <span className="text-xs text-secondary block mb-1">
                                        <i className="fas fa-phone text-primary mr-1" />
                                        Contact
                                    </span>
                                    <span className="text-sm font-medium text-text">
                                        {provider.phone}
                                    </span>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {profile?.skills && (
                    <div className="mb-5">
                        <label className="text-xs font-semibold text-secondary uppercase tracking-wider block mb-2">Specializations</label>
                        <div className="flex flex-wrap gap-1.5">
                            {profile.skills.split(',').map((skill, idx) => (
                                <span key={idx} className="badge badge-secondary text-xs px-2.5 py-1">
                                    {skill.trim()}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-top">
                    {onChat && (
                        <button
                            type="button"
                            onClick={() => {
                                if (isContactLocked) {
                                    toast.error("Messaging specialists directly requires a Plus or Premium subscription. Please upgrade to start messaging.");
                                    navigate("/subscription");
                                    return;
                                }
                                onChat();
                            }}
                            className={`btn btn-outline-primary btn-sm ${isContactLocked ? 'opacity-80' : ''}`}
                            title={isContactLocked ? "Subscription required" : "Chat with provider"}
                        >
                            <i className={isContactLocked ? "fas fa-lock mr-1" : "fas fa-comment-dots mr-1"} />
                            Chat {isContactLocked && "(Locked)"}
                        </button>
                    )}
                    {onViewFullProfile && (
                        <button
                            type="button"
                            onClick={onViewFullProfile}
                            className="btn btn-primary btn-sm"
                            style={{ background: '#FF7900', borderColor: '#ea580c' }}
                        >
                            <i className="fas fa-external-link-alt mr-1" />
                            Full Profile
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn btn-secondary btn-sm"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
});
