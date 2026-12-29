import { db } from "../../../../shared/database/client";
import { Quotation } from "../../domain/entities/quotation.entity";
import { IQuotationRepository, GetProviderQuotationsParams, ProviderQuotationsResult } from "../../domain/repositories/IQuotationRepository";
import { CreateQuotationRepoDto } from "../../application/dtos/request/submit-quotation.dto";
import { UpdateQuotationRepoDto } from "../../application/dtos/request/update-quotation.dto";
import { QuotationMapper } from "../../application/mappers/quotation.mapper";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class PrismaQuotationRepository implements IQuotationRepository {
    private async syncExpiredQuotations(): Promise<void> {
        try {
            const now = new Date();
            const pendingRecords = await db.orm.public.quotations
                .where({ status: INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.PENDING as never })
                .all();

            const expiredIds: string[] = [];
            for (const record of pendingRecords) {
                if (!record.valid_until_date) continue;
                const rawDate = record.valid_until_date as string | number | Date | { epochMilliseconds?: bigint | number };
                const dateVal = typeof rawDate === "object" && rawDate !== null && "epochMilliseconds" in rawDate && rawDate.epochMilliseconds
                    ? new Date(Number(rawDate.epochMilliseconds))
                    : new Date(rawDate as string | number | Date);

                if (!isNaN(dateVal.getTime()) && now.getTime() > dateVal.getTime()) {
                    expiredIds.push(record.id);
                }
            }

            if (expiredIds.length > 0) {
                await db.orm.public.quotations
                    .where((q) => q.id.in(expiredIds))
                    .updateAll({
                        status: INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.EXPIRED as never,
                        rejection_reason: INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.QUOTATION_VALIDITY_EXPIRED as never
                    } as never);
            }
        } catch {
            return;
        }
    }

    async findById(id: string): Promise<Quotation | null> {
        await this.syncExpiredQuotations();
        const record = await db.orm.public.quotations
            .where({ id: id as never })
            .first();

        if (!record) return null;
        return QuotationMapper.toDomain(record);
    }

    async findByRequestIdAndProviderId(
        serviceRequestId: string,
        providerId: string
    ): Promise<Quotation | null> {
        await this.syncExpiredQuotations();
        const record = await db.orm.public.quotations
            .where({
                service_request_id: serviceRequestId as never,
                provider_id: providerId as never
            })
            .first();

        if (!record) return null;
        return QuotationMapper.toDomain(record);
    }

    async findByServiceRequestId(serviceRequestId: string): Promise<Quotation[]> {
        await this.syncExpiredQuotations();
        const records = await db.orm.public.quotations
            .where({ service_request_id: serviceRequestId as never })
            .all();

        return records.map((r) => QuotationMapper.toDomain(r as unknown as Record<string, unknown>));
    }

    async create(data: CreateQuotationRepoDto): Promise<Quotation | null> {
        const persistence = QuotationMapper.toPersistence(data);
        const created = await db.orm.public.quotations.create(persistence as never);

        if (!created) return null;
        return QuotationMapper.toDomain(created);
    }

    async update(id: string, data: UpdateQuotationRepoDto): Promise<Quotation | null> {
        const persistence = QuotationMapper.toUpdatePersistence(data);
        const updated = await db.orm.public.quotations
            .where({ id: id as never })
            .update(persistence as never);

        if (!updated) return null;
        return QuotationMapper.toDomain(updated);
    }

    async findByProviderId(providerId: string, params: GetProviderQuotationsParams): Promise<ProviderQuotationsResult> {
        await this.syncExpiredQuotations();
        const { page, limit, status, sortBy } = params;

        let query = db.orm.public.quotations.where({ provider_id: providerId as never });

        if (status && status !== INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.ALL) {
            query = query.where({ status: status as never });
        }

        if (sortBy === INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.OLDEST) {
            query = query.orderBy((q) => q.created_at.asc());
        } else {
            query = query.orderBy((q) => q.created_at.desc());
        }

        const totalResult = await query.aggregate((agg) => ({ total: agg.count() }));
        const offset = (page - 1) * limit;
        const paginated = await query.offset(offset).limit(limit).all();

        const statusRows = await db.orm.public.quotations
            .where({ provider_id: providerId as never })
            .select(INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.STATUS)
            .all();

        const statusList = [INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.PENDING, INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.ACCEPTED, INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.REJECTED, INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.EXPIRED, INFRASTRUCTURE_CONSTANTS.QUOTATION_SUBMISSION.WITHDRAWN];
        const counts: Record<string, number> = { ALL: statusRows.length };
        for (const s of statusList) {
            counts[s] = statusRows.filter((r) => r.status === s).length;
        }

        const total = totalResult.total;
        const totalPages = Math.ceil(total / limit) || 1;

        return {
            quotations: paginated.map((r) => QuotationMapper.toDomain(r as unknown as Record<string, unknown>)),
            total,
            totalPages,
            page,
            limit,
            counts
        };
    }
}
