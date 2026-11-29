import { randomUUID } from "crypto";
import { db } from "../../../../shared/database/client";
import { IAiUsageRepository, RecordAiUsageParams } from "../../domain/repositories/IAiUsageRepository";
import { AiUsageRecord } from "../../domain/entities/ai-usage-record.entity";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";

export class PrismaAiUsageRepository implements IAiUsageRepository {
    async getUsageCount(userId: string, periodStart: Date, periodEnd: Date, featureCode: string = "ai_assistant_access"): Promise<number> {
        const records = await db.orm.public.ai_usage_records
            .where({
                user_id: userId as never,
                feature_code: featureCode as never
            })
            .all();

        const periodStartMs = periodStart.getTime();
        const periodEndMs = periodEnd.getTime();

        let totalRequests = 0;
        for (const r of records) {
            const startMs = SubscriptionMapper.parseDate(r.period_start).getTime();
            const endMs = SubscriptionMapper.parseDate(r.period_end).getTime();

            if (startMs >= periodStartMs && endMs <= periodEndMs + 86400000) {
                totalRequests += Number(r.requests_count ?? 1);
            }
        }

        return totalRequests;
    }

    async recordUsage(params: RecordAiUsageParams): Promise<AiUsageRecord> {
        const featureCode = params.featureCode || "ai_assistant_access";
        const tokensUsed = params.tokensUsed || 0;

        const records = await db.orm.public.ai_usage_records
            .where({
                user_id: params.userId as never,
                feature_code: featureCode as never
            })
            .all();

        const periodStartMs = params.periodStart.getTime();
        const periodEndMs = params.periodEnd.getTime();

        const existingRecord = records.find((r) => {
            const startMs = SubscriptionMapper.parseDate(r.period_start).getTime();
            const endMs = SubscriptionMapper.parseDate(r.period_end).getTime();
            return Math.abs(startMs - periodStartMs) < 86400000 && Math.abs(endMs - periodEndMs) < 86400000;
        });

        if (existingRecord) {
            const updated = await db.orm.public.ai_usage_records
                .where({ id: existingRecord.id as never })
                .update({
                    requests_count: (Number(existingRecord.requests_count ?? 1) + 1) as never,
                    tokens_used: (Number(existingRecord.tokens_used ?? 0) + tokensUsed) as never
                } as never);

            return SubscriptionMapper.toAiUsageDomain(updated);
        }

        const id = randomUUID();
        const created = await db.orm.public.ai_usage_records.create({
            id: id as never,
            user_id: params.userId as never,
            subscription_id: (params.subscriptionId ?? null) as never,
            feature_code: featureCode as never,
            tokens_used: tokensUsed as never,
            requests_count: 1 as never,
            period_start: params.periodStart as never,
            period_end: params.periodEnd as never
        } as never);

        return SubscriptionMapper.toAiUsageDomain(created);
    }
}
