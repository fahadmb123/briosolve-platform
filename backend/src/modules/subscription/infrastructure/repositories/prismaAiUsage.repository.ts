import { db } from "../../../../shared/database/client";
import { IAiUsageRepository, RecordAiUsageParams } from "../../domain/repositories/IAiUsageRepository";
import { AiUsageRecord } from "../../domain/entities/ai-usage-record.entity";
import { SubscriptionMapper } from "../../application/mappers/subscription.mapper";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class PrismaAiUsageRepository implements IAiUsageRepository {
    async getUsageRecord(
        userId: string,
        subscriptionId?: string | null,
        featureCode: string = INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS
    ): Promise<AiUsageRecord | null> {
        let query = db.orm.public.ai_usage_records.where({
            user_id: userId as never,
            feature_code: featureCode as never
        });

        if (subscriptionId) {
            query = query.where({ subscription_id: subscriptionId as never });
        }

        const record = await query.first();
        if (!record) return null;
        return SubscriptionMapper.toAiUsageDomain(record);
    }

    async getUsageCount(
        userId: string,
        subscriptionId?: string | null,
        featureCode: string = INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS
    ): Promise<number> {
        let query = db.orm.public.ai_usage_records.where({
            user_id: userId as never,
            feature_code: featureCode as never
        });

        if (subscriptionId) {
            query = query.where({ subscription_id: subscriptionId as never });
        }

        const record = await query.first();
        return record ? Number(record.requests_count ?? 0) : 0;
    }

    async recordUsage(params: RecordAiUsageParams): Promise<AiUsageRecord | null> {
        const featureCode = params.featureCode || INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.AI_ASSISTANT_ACCESS;
        const tokensUsed = params.tokensUsed || 0;

        let query = db.orm.public.ai_usage_records.where({
            user_id: params.userId as never,
            feature_code: featureCode as never
        });

        if (params.subscriptionId) {
            query = query.where({ subscription_id: params.subscriptionId as never });
        }

        const existingRecord = await query.first();

        if (existingRecord) {
            const updated = await db.orm.public.ai_usage_records
                .where({ id: existingRecord.id as never })
                .update({
                    requests_count: (Number(existingRecord.requests_count ?? 0) + 1) as never,
                    tokens_used: (Number(existingRecord.tokens_used ?? 0) + tokensUsed) as never
                } as never);

            if (!updated) return null;
            return SubscriptionMapper.toAiUsageDomain(updated);
        }

        const persistenceData = SubscriptionMapper.toAiUsagePersistence(params);
        const created = await db.orm.public.ai_usage_records.create(persistenceData as never);

        if (!created) return null;
        return SubscriptionMapper.toAiUsageDomain(created);
    }
}
