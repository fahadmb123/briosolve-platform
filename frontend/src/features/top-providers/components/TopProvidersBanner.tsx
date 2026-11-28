import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { topProvidersService } from "../services/topProviders.service";
import type { TopProviderItem, TopProvidersResponse } from "../types";
import "../styles/topProvidersBanner.css";

const RANK_BADGES = [
    { rank: 1, label: "1st", icon: "fas fa-crown", pillClass: "rank-pill-1st" },
    { rank: 2, label: "2nd", icon: "fas fa-trophy", pillClass: "rank-pill-2nd" },
    { rank: 3, label: "3rd", icon: "fas fa-medal", pillClass: "rank-pill-3rd" }
];

function getCategoryIcon(categoryName: string): string {
    const lower = (categoryName || "").toLowerCase();
    if (lower.includes("electric")) return "fas fa-bolt";
    if (lower.includes("plumb")) return "fas fa-tint";
    if (lower.includes("ac") || lower.includes("cool") || lower.includes("air")) return "fas fa-snowflake";
    if (lower.includes("clean")) return "fas fa-broom";
    if (lower.includes("paint")) return "fas fa-paint-roller";
    if (lower.includes("carpent") || lower.includes("wood")) return "fas fa-hammer";
    if (lower.includes("appliance") || lower.includes("repair")) return "fas fa-wrench";
    return "fas fa-tools";
}

function formatReviews(count: number): string {
    if (count >= 1000) {
        return `${(count / 1000).toFixed(1)}k reviews`;
    }
    return `${count} reviews`;
}

export const TopProvidersBanner: React.FC = () => {
    const [data, setData] = useState<TopProvidersResponse | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    useEffect(() => {
        let isMounted = true;
        const fetchTopProviders = async () => {
            setIsLoading(true);
            const res = await topProvidersService.getTopProviders();
            if (isMounted) {
                setData(res);
                setIsLoading(false);
            }
        };
        fetchTopProviders();
        return () => {
            isMounted = false;
        };
    }, []);

    const allProviders: TopProviderItem[] = data?.allTopProviders || [];
    const top3Providers: TopProviderItem[] = allProviders.slice(0, 3);

    if (isLoading) {
        return (
            <div className="top-providers-loop-strip">
                <div className="top-providers-strip-skeleton">
                    <div className="strip-skeleton-item" />
                    <div className="strip-skeleton-item" />
                    <div className="strip-skeleton-item" />
                </div>
            </div>
        );
    }

    if (top3Providers.length === 0) {
        return (
            <div className="top-providers-loop-strip">
                <div className="top-providers-fallback-row">
                    <div className="top-providers-strip-brand">
                        <i className="fas fa-crown"></i>
                        <span>TOP RATED PROVIDERS</span>
                    </div>
                    <span className="top-providers-strip-msg">
                        Direct competitive quotes from verified local experts in minutes
                    </span>
                    <Link to="/nearby-providers" className="top-providers-strip-link">
                        <span>Find Pros</span>
                        <i className="fas fa-arrow-right"></i>
                    </Link>
                </div>
            </div>
        );
    }

    const loopItems = [
        ...top3Providers,
        ...top3Providers,
        ...top3Providers,
        ...top3Providers
    ];

    return (
        <div className="top-providers-loop-strip">
            <div className="top-providers-navbar-tag">
                <i className="fas fa-crown"></i>
                <span>Top Providers</span>
            </div>
            <div className="top-providers-loop-viewport">
                <div className="top-providers-loop-track">
                    {loopItems.map((provider, index) => {
                        const rankIndex = index % top3Providers.length;
                        const badge = RANK_BADGES[rankIndex] || RANK_BADGES[0];
                        return (
                            <React.Fragment key={`${provider.id}-${index}`}>
                                <Link
                                    to={`/nearby-providers/${provider.id}`}
                                    className="top-provider-strip-item"
                                    title={`View ${provider.businessName || provider.name}`}
                                >
                                    <div className={`top-provider-rank-pill ${badge.pillClass}`}>
                                        <i className={badge.icon}></i>
                                        <span>{badge.label}</span>
                                    </div>

                                    <div className="top-provider-avatar-circle-wrap">
                                        {provider.avatar ? (
                                            <img
                                                src={provider.avatar}
                                                alt={provider.businessName || provider.name}
                                                className="top-provider-avatar-circle"
                                            />
                                        ) : (
                                            <div className="top-provider-avatar-circle-fallback">
                                                {(provider.businessName || provider.name).charAt(0).toUpperCase()}
                                            </div>
                                        )}
                                        <span className="top-provider-circle-check">
                                            <i className="fas fa-check"></i>
                                        </span>
                                    </div>

                                    <div className="top-provider-text-col">
                                        <span className="top-provider-business-name">
                                            {provider.businessName || provider.name}
                                        </span>
                                        <div className="top-provider-sub-rating">
                                            <i className="fas fa-star"></i>
                                            <span className="rating-value">{Number(provider.averageRating).toFixed(1)}</span>
                                            <span className="reviews-value">({formatReviews(provider.totalReviews)})</span>
                                        </div>
                                        <div className="top-provider-sub-category">
                                            <i className={getCategoryIcon(provider.categoryName)}></i>
                                            <span>{provider.categoryName}</span>
                                        </div>
                                    </div>
                                </Link>

                                <div className="top-providers-strip-divider" aria-hidden="true" />
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
