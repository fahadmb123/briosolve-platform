import { IFeaturedProvidersRepository } from "../../domain/repositories/IFeaturedProvidersRepository";
import { RawProviderCandidate } from "../../domain/entities/rawProviderCandidate";
import { db } from "../../../../shared/database/client";
import { StorageUtil } from "../../../../shared/utils/storage.util";

export class PrismaFeaturedProvidersRepository implements IFeaturedProvidersRepository {
    async getRawProviderCandidates(): Promise<RawProviderCandidate[]> {
        let profiles: any[] = [];
        let users: any[] = [];
        let reviews: any[] = [];
        let bookings: any[] = [];
        let categories: any[] = [];
        let services: any[] = [];
        let providerServices: any[] = [];

        try {
            [
                profiles,
                users,
                reviews,
                bookings,
                categories,
                services,
                providerServices
            ] = await Promise.all([
                db.orm.public.provider_profiles.all(),
                db.orm.public.users.all(),
                db.orm.public.reviews.all(),
                db.orm.public.bookings.all(),
                db.orm.public.categories.all(),
                db.orm.public.services.all(),
                db.orm.public.provider_services.all()
            ]);
        } catch {
            return [];
        }

        const userMap = new Map<string, any>();
        for (const u of users) {
            userMap.set(u.id, u);
        }

        const categoryMap = new Map<string, string>();
        for (const c of categories) {
            categoryMap.set(c.id, c.name);
        }

        const serviceToCategoryMap = new Map<string, { categoryId: string; categoryName: string }>();
        for (const s of services) {
            const catId = (s as any).category_id;
            const catName = categoryMap.get(catId) || "General Services";
            serviceToCategoryMap.set(s.id, { categoryId: catId, categoryName: catName });
        }

        const providerCategoriesMap = new Map<string, { categoryId: string; categoryName: string }[]>();
        for (const ps of providerServices) {
            const providerId = (ps as any).provider_id;
            const serviceId = (ps as any).service_id;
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
            const providerId = (r as any).provider_id;
            const ratingVal = Number((r as any).rating) || 0;
            if (providerId && ratingVal > 0) {
                const existing = reviewStatsMap.get(providerId) || { totalRating: 0, count: 0 };
                existing.totalRating += ratingVal;
                existing.count += 1;
                reviewStatsMap.set(providerId, existing);
            }
        }

        const completedBookingsMap = new Map<string, number>();
        for (const b of bookings) {
            const providerId = (b as any).provider_id;
            const status = String((b as any).status || "").toUpperCase();
            if (providerId && status === "COMPLETED") {
                const count = completedBookingsMap.get(providerId) || 0;
                completedBookingsMap.set(providerId, count + 1);
            }
        }

        const candidates: RawProviderCandidate[] = [];

        for (const p of profiles) {
            const user = userMap.get(p.user_id);
            if (!user) continue;

            const isBlocked = Boolean((user as any).is_blocked);
            if (isBlocked) continue;

            const userStatus = String((user as any).status || "").toUpperCase();
            if (userStatus === "SUSPENDED" || userStatus === "DEACTIVATED") continue;

            const stats = reviewStatsMap.get(p.id) || reviewStatsMap.get(p.user_id) || { totalRating: 0, count: 0 };
            const averageRating = stats.count > 0 ? Number((stats.totalRating / stats.count).toFixed(1)) : 5.0;
            const totalReviews = stats.count;

            const completedCount = completedBookingsMap.get(p.id) || completedBookingsMap.get(p.user_id) || Number((p as any).completed_jobs || 0);

            const providerCats = providerCategoriesMap.get(p.id) || [];
            if (providerCats.length === 0) {
                candidates.push({
                    id: p.id,
                    userId: p.user_id,
                    name: (user as any).name || (p as any).business_name || "Service Provider",
                    businessName: (p as any).business_name || null,
                    avatar: StorageUtil.getPublicUrl((p as any).profile_image || (user as any).avatar_url || null),
                    categoryId: "general",
                    categoryName: "Home Services",
                    averageRating,
                    totalReviews,
                    completedBookings: completedCount
                });
            } else {
                for (const cat of providerCats) {
                    candidates.push({
                        id: p.id,
                        userId: p.user_id,
                        name: (user as any).name || (p as any).business_name || "Service Provider",
                        businessName: (p as any).business_name || null,
                        avatar: StorageUtil.getPublicUrl((p as any).profile_image || (user as any).avatar_url || null),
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
