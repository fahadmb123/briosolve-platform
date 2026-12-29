import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ILlmAdapter } from "../../../domain/adapters/ILlmAdapter";
import { CompareQuotationsRequestDto } from "../../dtos/request/compare-quotations.request.dto";
import { CompareQuotationsResponseDto } from "../../dtos/response/compare-quotations.response.dto";
import { GetRequestQuotationsInputDto } from "../../../../quotation-submission/application/dtos/request/get-request-quotations.dto";
import { RequestQuotationsResponseDto } from "../../../../quotation-submission/application/dtos/response/request-quotations-response.dto";
import {
    buildQuotationComparisonSystemPrompt,
    buildQuotationComparisonUserPrompt,
    QuotationComparisonBidPayload
} from "../../prompts";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { USER_ROLES } from "../../../../../shared/constants/domain";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class CompareQuotationsUseCase implements IUseCase<CompareQuotationsRequestDto, CompareQuotationsResponseDto> {
    constructor(
        private readonly _getRequestQuotationsUseCase: IUseCase<GetRequestQuotationsInputDto, RequestQuotationsResponseDto>,
        private readonly _llmAdapter: ILlmAdapter
    ) {}

    async execute(input: CompareQuotationsRequestDto): Promise<CompareQuotationsResponseDto> {
        if (!input.serviceRequestId) {
            throw new ApplicationError(ERROR_CODES.MISSING_SERVICE_REQUEST_ID, ERROR_MESSAGES.AI.SERVICE_REQUEST_ID_IS_REQUIRED, ERROR_KINDS.VALIDATION);
        }

        const quotationResult = await this._getRequestQuotationsUseCase.execute({
            serviceRequestId: input.serviceRequestId,
            userId: input.userId,
            userRole: USER_ROLES.CUSTOMER
        });

        const quotations = quotationResult.quotations || [];
        if (quotations.length === 0) {
            throw new ApplicationError(ERROR_CODES.NO_QUOTATIONS_AVAILABLE, ERROR_MESSAGES.AI.NO_QUOTATIONS_HAVE_BEEN_SUBMITTED_FOR_THIS_REQUE, ERROR_KINDS.NOT_FOUND);
        }

        const activeQuotations = quotations.filter(
            (q) => q.status !== APPLICATION_CONSTANTS.AI.EXPIRED && q.status !== APPLICATION_CONSTANTS.AI.REJECTED && q.status !== APPLICATION_CONSTANTS.AI.WITHDRAWN
        );
        const expiredCount = quotations.filter((q) => q.status === APPLICATION_CONSTANTS.AI.EXPIRED).length;

        if (activeQuotations.length === 0) {
            return {
                recommendedWinnerId: APPLICATION_CONSTANTS.AI.EMPTY,
                rankings: quotations.map((q, idx) => ({
                    quotationId: q.id,
                    providerName: q.provider.businessName || q.provider.name || APPLICATION_CONSTANTS.AI.PROVIDER,
                    rank: idx + 1,
                    score: 0,
                    pros: [
                        `Amount: ₹${q.amount}`
                    ],
                    cons: [
                        `Quotation has ${q.status.toLowerCase()}`
                    ],
                    verdict: `Expired on ${new Date(q.validUntilDate).toLocaleDateString(APPLICATION_CONSTANTS.AI.EN_US, { month: APPLICATION_CONSTANTS.AI.SHORT, day: APPLICATION_CONSTANTS.AI.NUMERIC, year: APPLICATION_CONSTANTS.AI.NUMERIC })}. Cannot be accepted.`
                })),
                aiSummary: `All ${quotations.length} received quotation(s) for this request have expired or are no longer active. No active bids are available for comparison.`
            };
        }

        if (activeQuotations.length < 3) {
            return {
                recommendedWinnerId: APPLICATION_CONSTANTS.AI.EMPTY,
                rankings: activeQuotations.map((q, idx) => ({
                    quotationId: q.id,
                    providerName: q.provider.businessName || q.provider.name || APPLICATION_CONSTANTS.AI.PROVIDER,
                    rank: idx + 1,
                    score: 0,
                    pros: [
                        `Price: ₹${q.amount}`,
                        ...(q.includedItems && q.includedItems.length > 0 ? [`Includes: ${q.includedItems.join(APPLICATION_CONSTANTS.AI.STR__4)}`] : [])
                    ],
                    cons: [
                        `Fewer than 3 active quotations available for comparison (received ${activeQuotations.length})`
                    ],
                    verdict: `Quotation of ₹${q.amount} from ${q.provider.businessName || q.provider.name || APPLICATION_CONSTANTS.AI.PROVIDER}.`
                })),
                aiSummary: `You have received ${activeQuotations.length} active quotation(s) so far. A comprehensive comparative ranking requires at least 3 active quotations to ensure a fair and competitive market comparison across price, ratings, and warranty. You can wait for more providers to submit quotes, or manually review the ${activeQuotations.length} quote(s) received so far.`
            };
        }

        const topN = Math.max(1, Math.min(input.topN || 3, activeQuotations.length));

        const sanitizedBids: QuotationComparisonBidPayload[] = activeQuotations.map((q) => ({
            quotationId: q.id,
            amount: q.amount,
            quotationType: q.quotationType,
            workDescription: q.workDescription,
            includedItems: q.includedItems,
            excludedItems: q.excludedItems,
            estimatedDuration: q.estimatedDuration,
            availableDateTime: q.availableDateTime,
            extraChargePolicy: q.extraChargePolicy,
            status: q.status,
            provider: {
                id: q.provider.id,
                businessName: q.provider.businessName,
                name: q.provider.name,
                experience: q.provider.experience,
                completedJobs: q.provider.completedJobs
            }
        }));

        const systemPrompt = buildQuotationComparisonSystemPrompt(topN);
        const userPrompt = buildQuotationComparisonUserPrompt(sanitizedBids, topN);

        const result = await this._llmAdapter.generateJsonResponse<CompareQuotationsResponseDto>(
            systemPrompt,
            userPrompt
        );

        if (!result || !result.recommendedWinnerId || !Array.isArray(result.rankings)) {
            throw new ApplicationError(ERROR_CODES.AI_MALFORMED_OUTPUT, ERROR_MESSAGES.AI.AI_MODEL_FAILED_TO_FORMAT_COMPARISON_PROPERLY, ERROR_KINDS.INTERNAL);
        }

        const boundedRankings = result.rankings.slice(0, topN).map((item, idx) => ({
            quotationId: item.quotationId,
            providerName: item.providerName || APPLICATION_CONSTANTS.AI.PROVIDER,
            rank: idx + 1,
            score: typeof item.score === "number" ? item.score : 80,
            pros: Array.isArray(item.pros) ? item.pros : [],
            cons: Array.isArray(item.cons) ? item.cons : [],
            verdict: item.verdict || APPLICATION_CONSTANTS.AI.EMPTY
        }));

        const winnerExists = boundedRankings.some((r) => r.quotationId === result.recommendedWinnerId);
        const resolvedWinnerId = winnerExists ? result.recommendedWinnerId : (boundedRankings[0]?.quotationId || activeQuotations[0].id);

        const summaryNote = expiredCount > 0
            ? ` (${expiredCount} expired quotation(s) excluded from active comparison)`
            : APPLICATION_CONSTANTS.AI.EMPTY;

        return {
            recommendedWinnerId: resolvedWinnerId,
            rankings: boundedRankings,
            aiSummary: (result.aiSummary || APPLICATION_CONSTANTS.AI.COMPARISON_COMPLETED_BASED_ON_PRICE_PROVIDER_EXP) + summaryNote
        };
    }
}
