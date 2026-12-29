import { ITopDemandedServicesRepository } from "../../domain/repositories/ITopDemandedServicesRepository";
import { TopDemandedServiceItemDto } from "../../application/dtos/response/top-demanded-services.response.dto";
import { db } from "../../../../shared/database/client";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

interface TopDemandedRow {
    id: string;
    category_id: string;
    service_id: string;
    subservice_id: string;
    provider_id: string;
    customer_id: string;
    city: string;
    name: string;
    status: string;
    service_request_id: string;
    description?: string | null;
    image?: string | null;
    [key: string]: unknown;
}

export class PrismaTopDemandedServicesRepository implements ITopDemandedServicesRepository {
    async getTopDemandedServices(providerUserId?: string, categoryId?: string, limit: number = 10): Promise<TopDemandedServiceItemDto[]> {
        let profiles: TopDemandedRow[] = [];
        let categories: TopDemandedRow[] = [];
        let services: TopDemandedRow[] = [];
        let providerServices: TopDemandedRow[] = [];
        let requests: TopDemandedRow[] = [];
        let quotations: TopDemandedRow[] = [];

        try {
            const [p, c, s, ps, reqs, quots] = await Promise.all([
                db.orm.public.provider_profiles.all(),
                db.orm.public.categories.all(),
                db.orm.public.services.all(),
                db.orm.public.provider_services.all(),
                db.orm.public.service_requests.all(),
                db.orm.public.quotations.all()
            ]);
        } catch {
            return [];
        }

        const offeredServiceIds = new Set<string>();
        let targetCategoryId = categoryId;

        if (providerUserId) {
            const providerProfile = profiles.find((p) => p.user_id === providerUserId);
            if (providerProfile) {
                const myServices = providerServices.filter((ps) => ps.provider_id === providerProfile.id);
                for (const ms of myServices) {
                    offeredServiceIds.add(ms.service_id);
                }
            }
        }

        const categoryMap = new Map<string, string>();
        for (const cat of categories) {
            if (cat.status === INFRASTRUCTURE_CONSTANTS.AI.ACTIVE) {
                categoryMap.set(cat.id, cat.name);
            }
        }

        let activeServices = services.filter((s) => s.status === INFRASTRUCTURE_CONSTANTS.AI.ACTIVE && categoryMap.has(s.category_id));
        if (targetCategoryId) {
            activeServices = activeServices.filter((s) => s.category_id === targetCategoryId);
        }

        const requestsByService = new Map<string, TopDemandedRow[]>();
        const quotationsByRequest = new Map<string, number[]>();

        for (const q of quotations) {
            if (!quotationsByRequest.has(q.service_request_id)) {
                quotationsByRequest.set(q.service_request_id, []);
            }
            const amountNum = Number(q.amount) || 0;
            if (amountNum > 0) {
                quotationsByRequest.get(q.service_request_id)!.push(amountNum);
            }
        }

        for (const req of requests) {
            if (req.subservice_id) {
                if (!requestsByService.has(req.subservice_id)) {
                    requestsByService.set(req.subservice_id, []);
                }
                requestsByService.get(req.subservice_id)!.push(req);
            }
        }

        const results: TopDemandedServiceItemDto[] = [];

        for (const s of activeServices) {
            const catName = categoryMap.get(s.category_id) || INFRASTRUCTURE_CONSTANTS.AI.GENERAL_2;
            const reqList = requestsByService.get(s.id) || [];
            const requestCount = reqList.length;
            const completedCount = reqList.filter((r) => r.status === INFRASTRUCTURE_CONSTANTS.AI.COMPLETED).length;

            const allPrices: number[] = [];
            for (const r of reqList) {
                const prices = quotationsByRequest.get(r.id) || [];
                allPrices.push(...prices);
            }

            const averagePrice = allPrices.length > 0
                ? Math.round(allPrices.reduce((acc, curr) => acc + curr, 0) / allPrices.length)
                : 0;

            const isOfferedByProvider = offeredServiceIds.has(s.id);
            const demandScore = requestCount * 20 + completedCount * 30 + (allPrices.length > 0 ? 10 : 0);

            let demandLevel: "VERY_HIGH" | "HIGH" | "MODERATE" = INFRASTRUCTURE_CONSTANTS.AI.MODERATE;
            if (requestCount >= 3 || completedCount >= 2) {
                demandLevel = INFRASTRUCTURE_CONSTANTS.AI.VERY_HIGH;
            } else if (requestCount >= 1 || completedCount >= 1) {
                demandLevel = INFRASTRUCTURE_CONSTANTS.AI.HIGH;
            }

            let recommendationReason: string = INFRASTRUCTURE_CONSTANTS.AI.EMPTY;
            if (isOfferedByProvider) {
                recommendationReason = requestCount > 0
                    ? `Already in your profile with ${requestCount} active customer requests recorded in our database.`
                    : INFRASTRUCTURE_CONSTANTS.AI.ACTIVE_IN_YOUR_PROFILE_IN_DEMAND_ACROSS_LOCAL_SE;
            } else {
                recommendationReason = requestCount > 0
                    ? `High demand! ${requestCount} customer requests logged. Add to your profile to receive quotes & bookings.`
                    : INFRASTRUCTURE_CONSTANTS.AI.POPULAR_SERVICE_IN_THIS_CATEGORY_ADDING_IT_TO_YO;
            }

            results.push({
                serviceId: s.id,
                serviceName: s.name,
                categoryId: s.category_id,
                categoryName: catName,
                description: s.description || null,
                requestCount,
                completedCount,
                averagePrice,
                demandLevel,
                demandScore,
                isOfferedByProvider,
                alreadyOffered: isOfferedByProvider,
                recommendationReason
            });
        }

        results.sort((a, b) => {
            if (b.requestCount !== a.requestCount) {
                return b.requestCount - a.requestCount;
            }
            if (b.demandScore !== a.demandScore) {
                return b.demandScore - a.demandScore;
            }
            return a.serviceName.localeCompare(b.serviceName);
        });

        return results.slice(0, limit);
    }
}
