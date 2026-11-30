import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { IAiUsageRepository } from "../../../subscription/domain/repositories/IAiUsageRepository";
import { AiTokenUsageDto } from "../dtos/response/ai-usage.response.dto";

export interface GetAiUsageInputDto {
    userId: string;
    subscriptionId?: string | null;
    tokenLimit?: number;
    tier?: string;
    planName?: string;
    periodEnd?: string | null;
}

export class GetAiUsageUseCase implements IUseCase<GetAiUsageInputDto, AiTokenUsageDto> {
    constructor(private readonly _aiUsageRepository: IAiUsageRepository) {}

    async execute(input: GetAiUsageInputDto): Promise<AiTokenUsageDto> {
        const usageRecord = await this._aiUsageRepository.getUsageRecord(
            input.userId,
            input.subscriptionId,
            "ai_assistant_access"
        );

        const limit = input.tokenLimit !== undefined ? input.tokenLimit : -1;
        const tokensUsed = usageRecord ? usageRecord.tokens_used : 0;
        const requestsCount = usageRecord ? usageRecord.requests_count : 0;
        const tokensRemaining = limit === -1 ? null : Math.max(0, limit - tokensUsed);
        const percentUsed = limit > 0 ? Math.min(100, Math.round((tokensUsed / limit) * 100)) : 0;

        return {
            tokensUsed,
            limitValue: limit,
            tokensRemaining,
            percentUsed,
            requestsCount,
            tier: input.tier || "FREE",
            planName: input.planName || "Starter",
            periodEnd: input.periodEnd || (usageRecord?.period_end ? usageRecord.period_end.toISOString() : null),
            lastTokens: 0,
        };
    }
}
