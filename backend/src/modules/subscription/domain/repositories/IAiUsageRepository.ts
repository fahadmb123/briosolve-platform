import { AiUsageRecord } from "../entities/ai-usage-record.entity";

export interface RecordAiUsageParams {
    userId: string;
    subscriptionId?: string | null;
    featureCode?: string;
    tokensUsed?: number;
    periodStart: Date;
    periodEnd: Date;
}

export interface IAiUsageRepository {
    getUsageCount(userId: string, periodStart: Date, periodEnd: Date, featureCode?: string): Promise<number>;
    recordUsage(params: RecordAiUsageParams): Promise<AiUsageRecord | null>;
}
