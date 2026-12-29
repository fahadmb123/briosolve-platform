import { Temporal } from "@js-temporal/polyfill";
import { db } from "../../../../shared/database/client";
import { ServiceRequest } from "../../domain/entities/serviceRequest.entity";
import { IServiceRequestRepository } from "../../domain/repositories/IServiceRequestRepository";
import { CreateServiceRequestRepoDto } from "../../application/dtos/request/create-service-request.dto";
import { UpdateServiceRequestRepoDto } from "../../application/dtos/request/update-service-request.dto";
import {
    ServiceRequestDetailsDto,
    GetCustomerRequestsOutputDto
} from "../../application/dtos/response/service-request.dto";
import { GetCustomerServiceRequestsInputDto } from "../../application/use-cases/queries/getCustomerServiceRequests.useCase";
import { ServiceRequestMapper } from "../../application/mappers/serviceRequest.mapper";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ERROR_CODES, ERROR_KINDS } from "../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../shared/constants/errors";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class ServiceRequestRepository implements IServiceRequestRepository {
    private async syncExpiredRequests(): Promise<void> {
        try {
            const endOfToday = new Date();
            endOfToday.setHours(23, 59, 59, 999);
            const endOfTodayInstant = Temporal.Instant.fromEpochMilliseconds(endOfToday.getTime());

            const records = await db.orm.public.service_requests
                .where((req) => req.status.in([INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.PENDING, INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.ACTIVE]))
                .where((req) => req.specific_date.isNotNull())
                .where((req) => req.specific_date.lte(endOfTodayInstant as never))
                .all();

            if (records.length === 0) return;

            const now = new Date();
            const expiredIds: string[] = [];

            for (const req of records) {
                const rawDate = req.specific_date as string | number | Date | { epochMilliseconds?: bigint | number };
                const dateVal = (typeof rawDate === "object" && rawDate !== null && "epochMilliseconds" in rawDate && rawDate.epochMilliseconds)
                    ? new Date(Number(rawDate.epochMilliseconds))
                    : new Date(rawDate as string | number | Date);

                if (isNaN(dateVal.getTime())) continue;

                let timeStr: string = INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.STR_23_59_59;
                if (req.available_time_to) {
                    timeStr = req.available_time_to.toString();
                    if (timeStr.length === 5) {
                        timeStr = `${timeStr}:00`;
                    }
                }

                const [hours, minutes] = timeStr.split(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.STR_).map(Number);
                const deadline = new Date(dateVal);
                deadline.setHours(
                    hours !== undefined && !isNaN(hours) ? hours : 23,
                    minutes !== undefined && !isNaN(minutes) ? minutes : 59,
                    59,
                    999
                );

                if (now.getTime() > deadline.getTime()) {
                    expiredIds.push(req.id);
                }
            }

            if (expiredIds.length === 0) return;

            await db.orm.public.service_requests
                .where((req) => req.id.in(expiredIds))
                .updateAll({
                    status: INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.EXPIRED as never,
                    updated_at: Temporal.Now.instant()
                } as never);

            await db.orm.public.service_request_providers
                .where((p) => p.service_request_id.in(expiredIds))
                .deleteAll();
        } catch {
            return;
        }
    }

    async findById(id: string): Promise<ServiceRequest | null> {
        await this.syncExpiredRequests();
        const record = await db.orm.public.service_requests
            .where({ id: id as never })
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.IMAGES)
            .first();

        if (!record) return null;
        return ServiceRequestMapper.toDomain(record);
    }

    async findDetailsById(id: string, customerId: string): Promise<ServiceRequestDetailsDto | null> {
        await this.syncExpiredRequests();
        const record = await db.orm.public.service_requests
            .where({ id: id as never, customer_id: customerId as never })
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.IMAGES)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CATEGORY)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.SUBSERVICE)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.ADDRESS)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CUSTOMER, (c) => c.include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CUSTOMER_PROFILE))
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.PROVIDERS)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.BOOKINGS)
            .first();

        if (!record) return null;
        return ServiceRequestMapper.toDetailsDto(record);
    }

    async findByCustomerId(
        input: GetCustomerServiceRequestsInputDto
    ): Promise<{ requests: ServiceRequestDetailsDto[]; total: number; counts: Record<string, number> }> {
        await this.syncExpiredRequests();
        const { customerId, page = 1, limit = 10, search, status, sortBy = INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.NEWEST } = input;
        const skip = (page - 1) * limit;

        let query = db.orm.public.service_requests.where({ customer_id: customerId as never });

        if (status && status !== INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.ALL) {
            query = query.where({ status: status as never });
        }

        if (search && search.trim()) {
            query = query.where((req) => req.title.ilike(`%${search.trim()}%`));
        }

        if (sortBy === INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.OLDEST) {
            query = query.orderBy((req) => req.updated_at.asc());
        } else {
            query = query.orderBy((req) => req.updated_at.desc());
        }

        const records = await query
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.IMAGES)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CATEGORY)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.SUBSERVICE)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.ADDRESS)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CUSTOMER, (c) => c.include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CUSTOMER_PROFILE))
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.PROVIDERS)
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.BOOKINGS)
            .offset(skip)
            .limit(limit)
            .all();

        const totalResult = await query.aggregate((agg) => ({ total: agg.count() }));

        const allRecords = await db.orm.public.service_requests
            .where({ customer_id: customerId as never })
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.BOOKINGS)
            .all();

        const isBookingDiagnosisClosed = (b: { status?: string; notes?: unknown }) => {
            if (b.status === INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CLOSED) return true;
            if (b.notes) {
                try {
                    const parsed = typeof b.notes === "string" ? JSON.parse(b.notes) : b.notes;
                    if (parsed && typeof parsed === "object") {
                        if (parsed.mismatchReport && parsed.mismatchReport.status === INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.ACCEPTED) {
                            return true;
                        }
                        if (Array.isArray(parsed.history)) {
                            const isDiagItem = parsed.history.some((h: { authorName?: string; note?: string }) => 
                                h.authorName === INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.SYSTEM_DIAGNOSIS_CLOSED || 
                                (h.note && h.note.toLowerCase().includes(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.DIAGNOSIS_ACCEPTED))
                            );
                            if (isDiagItem) return true;
                        }
                    }
                } catch {}
            }
            return false;
        };

        for (const r of allRecords) {
            const hasDiagnosisClosedBooking = Array.isArray(r.bookings) && r.bookings.some(isBookingDiagnosisClosed);
            if (hasDiagnosisClosedBooking && (r.status as string) !== INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CLOSED) {
                await db.orm.public.service_requests
                    .where({ id: r.id as never })
                    .update({ status: INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CLOSED as never, updated_at: Temporal.Now.instant() });
                r.status = INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CLOSED as never;
            } else {
                const hasCompletedBooking = Array.isArray(r.bookings) && r.bookings.some((b: { status?: string }) => b.status === INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.COMPLETED);
                if (hasCompletedBooking && r.status !== INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.COMPLETED) {
                    await db.orm.public.service_requests
                        .where({ id: r.id as never })
                        .update({ status: INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.COMPLETED as never, updated_at: Temporal.Now.instant() });
                    r.status = INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.COMPLETED as never;
                }
            }
        }

        const counts: Record<string, number> = {
            ALL: allRecords.length,
            DRAFT: 0,
            PENDING: 0,
            ACTIVE: 0,
            ACCEPTED: 0,
            IN_PROGRESS: 0,
            COMPLETED: 0,
            CANCELLED: 0,
            EXPIRED: 0,
            CLOSED: 0
        };

        allRecords.forEach((r) => {
            const st = r.status as string;
            if (st in counts) {
                counts[st] += 1;
            }
        });

        return {
            requests: records.map((record) => ServiceRequestMapper.toDetailsDto(record)),
            total: totalResult.total,
            counts
        };
    }

    async update(id: string, customerId: string, data: UpdateServiceRequestRepoDto): Promise<ServiceRequest | null> {
        return await db.transaction(async (tx) => {
            const updatePayload = ServiceRequestMapper.toUpdatePersistence(data);

            await tx.orm.public.service_requests
                .where({ id: id as never, customer_id: customerId as never })
                .update(updatePayload as never);

            if (data.imageUrls !== undefined) {
                await tx.orm.public.service_request_images
                    .where({ service_request_id: id as never })
                    .delete();

                if (data.imageUrls.length > 0) {
                    for (let i = 0; i < data.imageUrls.length; i++) {
                        const imageData = ServiceRequestMapper.toImagePersistence(id, data.imageUrls[i], i);
                        await tx.orm.public.service_request_images.create(imageData as never);
                    }
                }
            }

            const record = await tx.orm.public.service_requests
                .where({ id: id as never })
                .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.IMAGES)
                .first();

            if (!record) return null;
            return ServiceRequestMapper.toDomain(record);
        });
    }

    async cancel(id: string, customerId: string): Promise<ServiceRequest | null> {
        const existing = await db.orm.public.service_requests
            .where({ id: id as never, customer_id: customerId as never })
            .first();

        if (!existing) return null;

        if (existing.status !== INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.PENDING && existing.status !== INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.ACTIVE) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, ERROR_MESSAGES.SERVICE_REQUEST.ONLY_PENDING_OR_OPEN_REQUESTS_CAN_BE_CANCELLED, ERROR_KINDS.VALIDATION);
        }

        const updated = await db.orm.public.service_requests
            .where({ id: id as never })
            .update({
                status: INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.CANCELLED as never,
                updated_at: Temporal.Now.instant()
            });

        if (!updated) return null;

        const record = await db.orm.public.service_requests
            .where({ id: id as never })
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.IMAGES)
            .first();

        if (!record) return null;
        return ServiceRequestMapper.toDomain(record);
    }

    async create(data: CreateServiceRequestRepoDto): Promise<ServiceRequest | null> {
        return await db.transaction(async (tx) => {
            const persistenceData = ServiceRequestMapper.toPersistence(data);
            const created = await tx.orm.public.service_requests.create(persistenceData as never);

            if (!created) return null;

            const recordId = (created as { id: string }).id;

            if (data.imageUrls && data.imageUrls.length > 0) {
                for (let i = 0; i < data.imageUrls.length; i++) {
                    const imageData = ServiceRequestMapper.toImagePersistence(recordId, data.imageUrls[i], i);
                    await tx.orm.public.service_request_images.create(imageData as never);
                }
            }

            const finalRecord = await tx.orm.public.service_requests
                .where({ id: recordId as never })
                .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.IMAGES)
                .first();

            if (!finalRecord) return null;
            return ServiceRequestMapper.toDomain(finalRecord);
        });
    }

    async reopen(
        id: string,
        customerId: string,
        data: {
            urgency: "TODAY" | "THIS_WEEK" | "SPECIFIC_DATE" | "FLEXIBLE";
            specificDate: Date | null;
            availableTimeFrom?: string;
            availableTimeTo?: string;
        }
    ): Promise<ServiceRequest | null> {
        return await db.transaction(async (tx) => {
            const existing = await tx.orm.public.service_requests
                .where({ id: id as never, customer_id: customerId as never })
                .first();

            if (!existing) return null;

            if (existing.status !== INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.EXPIRED) {
                throw new ApplicationError(ERROR_CODES.INVALID_STATE, ERROR_MESSAGES.SERVICE_REQUEST.ONLY_EXPIRED_REQUESTS_CAN_BE_REOPENED, ERROR_KINDS.VALIDATION);
            }

            const updatePayload: Record<string, unknown> = {
                status: INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.PENDING as never,
                urgency: data.urgency as never,
                specific_date: data.specificDate ? Temporal.Instant.fromEpochMilliseconds(data.specificDate.getTime()) : null,
                updated_at: Temporal.Now.instant()
            };

            if (data.availableTimeFrom) {
                const trimmed = data.availableTimeFrom.trim();
                updatePayload.available_time_from = Temporal.PlainTime.from(trimmed.length === 5 ? `${trimmed}:00` : trimmed);
            }

            if (data.availableTimeTo) {
                const trimmed = data.availableTimeTo.trim();
                updatePayload.available_time_to = Temporal.PlainTime.from(trimmed.length === 5 ? `${trimmed}:00` : trimmed);
            }

            await tx.orm.public.service_requests
                .where({ id: id as never, customer_id: customerId as never })
                .update(updatePayload as never);

            await tx.orm.public.service_request_providers
                .where({ service_request_id: id as never })
                .update({ status: INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.MATCHED as never });

            const updated = await tx.orm.public.service_requests
                .where({ id: id as never })
                .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.IMAGES)
                .first();

            if (!updated) return null;
            return ServiceRequestMapper.toDomain(updated);
        });
    }

    async updateStatus(id: string, status: string): Promise<ServiceRequest | null> {
        const updated = await db.orm.public.service_requests
            .where({ id: id as never })
            .update({
                status: status as never,
                updated_at: Temporal.Now.instant()
            });

        if (!updated) return null;

        const record = await db.orm.public.service_requests
            .where({ id: id as never })
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_REQUEST.IMAGES)
            .first();

        if (!record) return null;
        return ServiceRequestMapper.toDomain(record);
    }
}
