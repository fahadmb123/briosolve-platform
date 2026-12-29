import { IFeaturedProvidersRepository } from "../../domain/repositories/IFeaturedProvidersRepository";
import { RawProviderCandidate } from "../../domain/entities/rawProviderCandidate";
import { db } from "../../../../shared/database/client";
import { StorageUtil } from "../../../../shared/utils/storage.util";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

interface FeaturedRow {
    id: string;
    user_id: string;
    category_id: string;
    provider_id: string;
    service_id: string;
    rating?: number;
    status?: string;
    is_blocked?: boolean;
    completed_jobs?: number;
    name?: string;
    business_name?: string | null;
    profile_image?: string | null;
    avatar_url?: string | null;
    [key: string]: unknown;
}

export class PrismaFeaturedProvidersRepository implements IFeaturedProvidersRepository {
    async getRawProviderCandidates(): Promise<RawProviderCandidate[]> {
        let profiles: FeaturedRow[] = [];
        let users: FeaturedRow[] = [];
        let reviews: FeaturedRow[] = [];
        let bookings: FeaturedRow[] = [];
        let categories: FeaturedRow[] = [];
        let services: FeaturedRow[] = [];
        let providerServices: FeaturedRow[] = [];

        try {
            const [p, u, r, b, c, s, ps] = await Promise.all([
                db.orm.public.provider_profiles.all(),
                db.orm.public.users.all(),
                db.orm.public.reviews.all(),
                db.orm.public.bookings.all(),
                db.orm.public.categories.all(),
                db.orm.public.services.all(),
                db.orm.public.provider_services.all()
            ]);
            profiles = p as unknown as FeaturedRow[];
            users = u as unknown as FeaturedRow[];
            reviews = r as unknown as FeaturedRow[];
            bookings = b as unknown as FeaturedRow[];
            categories = c as unknown as FeaturedRow[];
            services = s as unknown as FeaturedRow[];
            providerServices = ps as unknown as FeaturedRow[];
        } catch {
            return [];
        }

        const userMap = new Map<string, FeaturedRow>();
        for (const u of users) {
            userMap.set(u.id, u);
        }

        const categoryMap = new Map<string, string>();
        for (const c of categories) {
            categoryMap.set(c.id, c.name ?? INFRASTRUCTURE_CONSTANTS.AI.EMPTY);
        }

        const serviceToCategoryMap = new Map<string, { categoryId: string; categoryName: string }>();
        for (const s of services) {
            const catId = s.category_id;
            const catName = categoryMap.get(catId) || INFRASTRUCTURE_CONSTANTS.AI.GENERAL_SERVICES;
            serviceToCategoryMap.set(s.id, { categoryId: catId, categoryName: catName });
        }

        const providerCategoriesMap = new Map<string, { categoryId: string; categoryName: string }[]>();
        for (const ps of providerServices) {
            const providerId = ps.provider_id;
            const serviceId = ps.service_id;
            const catInfo = serviceToCategoryMap.get(serviceId);
            if (catInfo) {
                const current = providerCategoriesMap.get(providerId) || [];
                if (!current.some((c) => c.categoryId === catInfo.categoryId)) {
                    current.push(catInfo);
                    providerCategoriesMap.set(providerId, current);
                }
            }
        }

        const reviewStatsMap = new Map<string, { totalRating: number; count: number }>();
        for (const r of reviews) {
            const providerId = r.provider_id;
            const ratingVal = Number(r.rating) || 0;
            if (providerId && ratingVal > 0) {
                const existing = reviewStatsMap.get(providerId) || { totalRating: 0, count: 0 };
                existing.totalRating += ratingVal;
                existing.count += 1;
                reviewStatsMap.set(providerId, existing);
            }
        }

        const completedBookingsMap = new Map<string, number>();
        for (const b of bookings) {
            const providerId = b.provider_id;
            const status = String(b.status || INFRASTRUCTURE_CONSTANTS.AI.EMPTY).toUpperCase();
            if (providerId && status === INFRASTRUCTURE_CONSTANTS.AI.COMPLETED) {
                const count = completedBookingsMap.get(providerId) || 0;
                completedBookingsMap.set(providerId, count + 1);
            }
        }

        const candidates: RawProviderCandidate[] = [];

        for (const p of profiles) {
            const user = userMap.get(p.user_id);
            if (!user) continue;

            const isBlocked = Boolean(user.is_blocked);
            if (isBlocked) continue;

            const userStatus = String(user.status || INFRASTRUCTURE_CONSTANTS.AI.EMPTY).toUpperCase();
            if (userStatus === INFRASTRUCTURE_CONSTANTS.AI.SUSPENDED || userStatus === INFRASTRUCTURE_CONSTANTS.AI.DEACTIVATED) continue;

            const stats = reviewStatsMap.get(p.id) || reviewStatsMap.get(p.user_id) || { totalRating: 0, count: 0 };
            const averageRating = stats.count > 0 ? Number((stats.totalRating / stats.count).toFixed(1)) : 5.0;
            const totalReviews = stats.count;

            const completedCount = completedBookingsMap.get(p.id) || completedBookingsMap.get(p.user_id) || Number(p.completed_jobs || 0);

            const providerCats = providerCategoriesMap.get(p.id) || [];
            if (providerCats.length === 0) {
                candidates.push({
                    id: p.id,
                    userId: p.user_id,
                    name: user.name || p.business_name || INFRASTRUCTURE_CONSTANTS.AI.SERVICE_PROVIDER,
                    businessName: p.business_name || null,
                    avatar: StorageUtil.getPublicUrl(p.profile_image || user.avatar_url || null),
                    categoryId: INFRASTRUCTURE_CONSTANTS.AI.GENERAL,
                    categoryName: INFRASTRUCTURE_CONSTANTS.AI.HOME_SERVICES,
                    averageRating,
                    totalReviews,
                    completedBookings: completedCount
                });
            } else {
                for (const cat of providerCats) {
                    candidates.push({
                        id: p.id,
                        userId: p.user_id,
                        name: user.name || p.business_name || INFRASTRUCTURE_CONSTANTS.AI.SERVICE_PROVIDER,
                        businessName: p.business_name || null,
                        avatar: StorageUtil.getPublicUrl(p.profile_image || user.avatar_url || null),
                        categoryId: cat.categoryId,
                        categoryName: cat.categoryName,
                        averageRating,
                        totalReviews,
                        completedBookings: completedCount
                    });
                }
            }
        }

        return candidates;
    }
}
