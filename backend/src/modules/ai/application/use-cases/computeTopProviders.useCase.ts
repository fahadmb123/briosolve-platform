import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { IFeaturedProvidersRepository, RawProviderCandidate } from "../../domain/repositories/IFeaturedProvidersRepository";
import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { redisClient } from "../../../../shared/database/redis.client";
import { TopProviderItemDto, TopProvidersCategoryGroupDto, TopProvidersResponseDto } from "../dtos/response/top-providers.response.dto";
import { logger } from "../../../../shared/logger/logger";

const REDIS_KEY = "marketplace:featured_top_providers";
const REDIS_TTL_SECONDS = 26 * 60 * 60;

export class ComputeTopProvidersUseCase implements IUseCase<void, TopProvidersResponseDto> {
    constructor(
        private readonly _repository: IFeaturedProvidersRepository,
        private readonly _llmAdapter: ILlmAdapter
    ) {}

    private _computeScore(c: RawProviderCandidate): number {
        const ratingScore = (c.averageRating || 0) * 12;
        const jobScore = Math.min((c.completedBookings || 0) * 2.5, 30);
        const reviewScore = Math.min((c.totalReviews || 0) * 1.5, 10);
        return Math.round(ratingScore + jobScore + reviewScore);
    }

    private _getFallbackBadgeAndHighlight(c: RawProviderCandidate, rank: number): { badge: string; highlight: string } {
        if (rank === 0 && (c.completedBookings > 10 || c.totalReviews > 5)) {
            return {
                badge: "Top Rated Specialist",
                highlight: `Ranked #1 with a ${c.averageRating} star rating across verified bookings.`
            };
        }
        if (c.completedBookings >= 10) {
            return {
                badge: "High Job Volume",
                highlight: `Experienced specialist with ${c.completedBookings}+ completed service bookings.`
            };
        }
        if (c.averageRating >= 4.8 && c.totalReviews > 0) {
            return {
                badge: "Customer Favorite",
                highlight: `Consistently praised for punctual arrival and high workmanship quality.`
            };
        }
        return {
            badge: "Verified Pro",
            highlight: "Fully KYC screened and licensed professional on BrioSolve."
        };
    }

    private async _enrichWithAi(candidates: RawProviderCandidate[]): Promise<Map<string, { badge: string; highlight: string }>> {
        const resultMap = new Map<string, { badge: string; highlight: string }>();
        if (candidates.length === 0) return resultMap;

        try {
            const systemPrompt = "You are an expert service marketplace analyst for BrioSolve. For each provider candidate, output a JSON array of objects with fields: 'id' (string), 'badge' (2-4 words, e.g. 'Top Rated Specialist', 'High Job Volume', 'Customer Favorite'), and 'highlight' (1 concise sentence explaining their excellence). Output strictly valid JSON with no markdown wrapping.";
            const userPrompt = JSON.stringify(candidates.map((c) => ({
                id: c.id,
                businessName: c.businessName || c.name,
                category: c.categoryName,
                rating: c.averageRating,
                reviews: c.totalReviews,
                jobsDone: c.completedBookings
            })));

            const aiResponse = await this._llmAdapter.generateJsonResponse<Array<{ id: string; badge: string; highlight: string }>>(
                systemPrompt,
                userPrompt
            );

            if (Array.isArray(aiResponse)) {
                for (const item of aiResponse) {
                    if (item && item.id && item.badge) {
                        resultMap.set(item.id, {
                            badge: String(item.badge).trim(),
                            highlight: String(item.highlight || "").trim()
                        });
                    }
                }
            }
        } catch (err) {
            logger.warn({ err }, "LLM enrichment for top providers had error, using deterministic fallback");
        }

        return resultMap;
    }

    async execute(): Promise<TopProvidersResponseDto> {
        const rawCandidates = await this._repository.getRawProviderCandidates();

        const uniqueCandidatesMap = new Map<string, RawProviderCandidate>();
        for (const c of rawCandidates) {
            const existing = uniqueCandidatesMap.get(c.id);
            if (!existing || this._computeScore(c) > this._computeScore(existing)) {
                uniqueCandidatesMap.set(c.id, c);
            }
        }
        const distinctCandidates = Array.from(uniqueCandidatesMap.values());
        distinctCandidates.sort((a, b) => this._computeScore(b) - this._computeScore(a));

        const topOverallCandidates = distinctCandidates.slice(0, 8);
        const aiEnrichmentMap = await this._enrichWithAi(topOverallCandidates);

        const allTopProviders: TopProviderItemDto[] = topOverallCandidates.map((c, index) => {
            const aiData = aiEnrichmentMap.get(c.id) || this._getFallbackBadgeAndHighlight(c, index);
            return {
                id: c.id,
                userId: c.userId,
                name: c.name,
                businessName: c.businessName,
                avatar: c.avatar,
                categoryId: c.categoryId,
                categoryName: c.categoryName,
                averageRating: c.averageRating,
                totalReviews: c.totalReviews,
                completedBookings: c.completedBookings,
                score: this._computeScore(c),
                aiBadge: aiData.badge,
                aiHighlight: aiData.highlight
            };
        });

        const categoryGroups = new Map<string, { categoryId: string; categoryName: string; candidates: RawProviderCandidate[] }>();
        for (const c of rawCandidates) {
            const group = categoryGroups.get(c.categoryId) || {
                categoryId: c.categoryId,
                categoryName: c.categoryName,
                candidates: []
            };
            if (!group.candidates.some((item) => item.id === c.id)) {
                group.candidates.push(c);
            }
            categoryGroups.set(c.categoryId, group);
        }

        const byCategory: TopProvidersCategoryGroupDto[] = [];
        for (const group of categoryGroups.values()) {
            group.candidates.sort((a, b) => this._computeScore(b) - this._computeScore(a));
            const topCategoryCandidates = group.candidates.slice(0, 4);

            const categoryProviders: TopProviderItemDto[] = topCategoryCandidates.map((c, index) => {
                const aiData = aiEnrichmentMap.get(c.id) || this._getFallbackBadgeAndHighlight(c, index);
                return {
                    id: c.id,
                    userId: c.userId,
                    name: c.name,
                    businessName: c.businessName,
                    avatar: c.avatar,
                    categoryId: c.categoryId,
                    categoryName: c.categoryName,
                    averageRating: c.averageRating,
                    totalReviews: c.totalReviews,
                    completedBookings: c.completedBookings,
                    score: this._computeScore(c),
                    aiBadge: aiData.badge,
                    aiHighlight: aiData.highlight
                };
            });

            byCategory.push({
                categoryId: group.categoryId,
                categoryName: group.categoryName,
                providers: categoryProviders
            });
        }

        const payload: TopProvidersResponseDto = {
            lastCalculatedAt: new Date().toISOString(),
            allTopProviders,
            byCategory
        };

        try {
            await redisClient.set(REDIS_KEY, JSON.stringify(payload), { EX: REDIS_TTL_SECONDS });
            logger.info({ providerCount: allTopProviders.length }, "Top providers calculated and cached in Redis");
        } catch (redisError) {
            logger.error({ redisError }, "Failed to cache top providers in Redis");
        }

        return payload;
    }
}
