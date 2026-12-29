import type { Prisma } from "@prisma/client";
import { Temporal } from "@js-temporal/polyfill";
import { ServiceRequest, ServiceRequestImage, ServiceRequestStatus } from "../../domain/entities/serviceRequest.entity";
import { CreateServiceRequestRepoDto } from "../dtos/request/create-service-request.dto";
import { UpdateServiceRequestRepoDto } from "../dtos/request/update-service-request.dto";
import {
    ServiceRequestResponseDto,
    ServiceRequestDetailsDto,
    ServiceRequestAddressDto,
    ServiceRequestCustomerDto
} from "../dtos/response/service-request.dto";
import { StorageUtil } from "../../../../shared/utils/storage.util";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type ServiceRequestRecord = Prisma.ServiceRequestGetPayload<{}>;
export type ServiceRequestImageRecord = Prisma.ServiceRequestImageGetPayload<{}>;

export type ServiceRequestDetailsRecord = ServiceRequestRecord & {
    address?: {
        id: string;
        house_no?: string | null;
        area?: string | null;
        city?: string | null;
        district?: string | null;
        state?: string | null;
        pincode?: string | null;
        landmark?: string | null;
        latitude?: number | string | null;
        longitude?: number | string | null;
    } | null;
    customer?: {
        id: string;
        name: string;
        email: string;
        phone?: string | null;
        customer_profile?: { profile_image?: string | null } | null;
    } | null;
    category?: { name?: string; image?: string | null } | null;
    subservice?: { name?: string; image?: string | null } | null;
    providers?: Array<{ status?: string }>;
    bookings?: Array<{
        id: string;
        booking_number: string;
        status: string;
        payment_status: string;
        advance_amount?: number | string | null;
        total_amount?: number | string | null;
        notes?: unknown;
        created_at?: unknown;
    }>;
};

export class ServiceRequestMapper {
    static toDomain(record: ServiceRequestRecord): ServiceRequest {
        const createdAtRaw = record.created_at;
        const updatedAtRaw = record.updated_at;
        const specificDateRaw = record.specific_date;

        const parseDate = (val: typeof createdAtRaw | typeof specificDateRaw): Date | null => {
            if (!val) return null;
            if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
                const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
                return new Date(Number(epoch));
            }
            return new Date(val as unknown as string | Date);
        };

        const images: ServiceRequestImage[] = (record.images || []).map((img: ServiceRequestImageRecord) => {
            const imgCreatedDate = parseDate(img.created_at) ?? new Date();
            return {
                id: img.id,
                service_request_id: img.service_request_id,
                image_key: StorageUtil.getPublicUrl(img.image_key) ?? img.image_key,
                display_order: img.display_order,
                created_at: imgCreatedDate
            };
        });

        const createdDate = parseDate(createdAtRaw) ?? new Date();
        const updatedDate = parseDate(updatedAtRaw) ?? new Date();
        const specificDate = parseDate(specificDateRaw);

        return new ServiceRequest(
            record.id,
            record.customer_id,
            record.category_id,
            record.subservice_id ?? null,
            record.title,
            record.description,
            record.urgency,
            specificDate,
            record.address_id,
            record.available_time_from?.toString() ?? APPLICATION_CONSTANTS.SERVICE_REQUEST.EMPTY,
            record.available_time_to?.toString() ?? APPLICATION_CONSTANTS.SERVICE_REQUEST.EMPTY,
            record.status as ServiceRequestStatus,
            createdDate,
            updatedDate,
            images,
            record.answers ? (record.answers as unknown as ServiceRequest["answers"]) : null
        );
    }

    static toDto(serviceRequest: ServiceRequest): ServiceRequestResponseDto {
        return {
            id: serviceRequest.id,
            customer_id: serviceRequest.customer_id,
            category_id: serviceRequest.category_id,
            subservice_id: serviceRequest.subservice_id,
            title: serviceRequest.title,
            description: serviceRequest.description,
            urgency: serviceRequest.urgency,
            specific_date: serviceRequest.specific_date,
            address_id: serviceRequest.address_id,
            available_time_from: serviceRequest.available_time_from,
            available_time_to: serviceRequest.available_time_to,
            status: serviceRequest.status,
            created_at: serviceRequest.created_at,
            updated_at: serviceRequest.updated_at,
            images: serviceRequest.images,
            answers: serviceRequest.answers ?? null
        };
    }

    static toDetailsDto(record: ServiceRequestDetailsRecord, distanceKm?: number | null): ServiceRequestDetailsDto {
        const domain = ServiceRequestMapper.toDomain(record);
        const dto = ServiceRequestMapper.toDto(domain);

        let addressDetails: ServiceRequestAddressDto | null = null;
        if (record.address) {
            addressDetails = {
                id: record.address.id,
                house_no: record.address.house_no ?? null,
                area: record.address.area || APPLICATION_CONSTANTS.SERVICE_REQUEST.EMPTY,
                city: record.address.city || APPLICATION_CONSTANTS.SERVICE_REQUEST.EMPTY,
                district: record.address.district ?? null,
                state: record.address.state || APPLICATION_CONSTANTS.SERVICE_REQUEST.EMPTY,
                pincode: record.address.pincode || APPLICATION_CONSTANTS.SERVICE_REQUEST.EMPTY,
                landmark: record.address.landmark ?? null,
                latitude: record.address.latitude !== null && record.address.latitude !== undefined ? Number(record.address.latitude) : null,
                longitude: record.address.longitude !== null && record.address.longitude !== undefined ? Number(record.address.longitude) : null,
            };
        }

        let customerDetails: ServiceRequestCustomerDto | null = null;
        if (record.customer) {
            customerDetails = {
                id: record.customer.id,
                name: record.customer.name,
                email: record.customer.email,
                phone: record.customer.phone ?? null,
                profile_image: StorageUtil.getPublicUrl(record.customer.customer_profile?.profile_image)
            };
        }

        const providers = Array.isArray(record.providers) ? record.providers : [];
        const quotationsCount = providers.filter((p) => p.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.QUOTED).length;

        let latestBookingDto: ServiceRequestDetailsDto["latest_booking"] = null;
        let isDiagnosisClosed = false;
        if (Array.isArray(record.bookings) && record.bookings.length > 0) {
            const sorted = [...record.bookings].sort((a, b) => {
                const bTime = b.created_at ? new Date(String(b.created_at)).getTime() : 0;
                const aTime = a.created_at ? new Date(String(a.created_at)).getTime() : 0;
                return bTime - aTime;
            });
            const latest = sorted[0];
            let cancelReason: string | null = null;
            if (latest.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.CLOSED) {
                isDiagnosisClosed = true;
            }
            if (latest.notes) {
                try {
                    const parsed = typeof latest.notes === "string" ? JSON.parse(latest.notes) : latest.notes;
                    if (Array.isArray(parsed)) {
                        const cancelItem = (parsed as Array<{ status?: string; note?: string; authorName?: string }>).slice().reverse().find((item) => item.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.CANCELLED || item.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.CLOSED);
                        if (cancelItem && cancelItem.note) {
                            cancelReason = cancelItem.note;
                            if (cancelItem.authorName === APPLICATION_CONSTANTS.SERVICE_REQUEST.SYSTEM_DIAGNOSIS_CLOSED || cancelItem.note.toLowerCase().includes(APPLICATION_CONSTANTS.SERVICE_REQUEST.DIAGNOSIS_ACCEPTED)) {
                                isDiagnosisClosed = true;
                            }
                        }
                    } else if (typeof parsed === "object" && parsed !== null) {
                        const parsedObj = parsed as { mismatchReport?: { status?: string }; history?: Array<{ status?: string; note?: string; authorName?: string }> };
                        if (parsedObj.mismatchReport && parsedObj.mismatchReport.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.ACCEPTED) {
                            isDiagnosisClosed = true;
                        }
                        if (Array.isArray(parsedObj.history)) {
                            const cancelItem = parsedObj.history.slice().reverse().find((item) => item.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.CANCELLED || item.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.CLOSED);
                            if (cancelItem && cancelItem.note) {
                                cancelReason = cancelItem.note;
                                if (cancelItem.authorName === APPLICATION_CONSTANTS.SERVICE_REQUEST.SYSTEM_DIAGNOSIS_CLOSED || cancelItem.note.toLowerCase().includes(APPLICATION_CONSTANTS.SERVICE_REQUEST.DIAGNOSIS_ACCEPTED)) {
                                    isDiagnosisClosed = true;
                                }
                            }
                        }
                    }
                } catch {
                    cancelReason = typeof latest.notes === "string" ? latest.notes : null;
                }
            }
            latestBookingDto = {
                id: latest.id,
                booking_number: latest.booking_number,
                status: latest.status,
                payment_status: latest.payment_status,
                advance_amount: Number(latest.advance_amount || 0),
                total_amount: Number(latest.total_amount || 0),
                cancellation_reason: cancelReason,
                is_diagnosis_closed: isDiagnosisClosed
            };
        }

        let effectiveStatus = dto.status;
        if (latestBookingDto?.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.CLOSED || isDiagnosisClosed || dto.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.CLOSED) {
            effectiveStatus = APPLICATION_CONSTANTS.SERVICE_REQUEST.CLOSED;
        } else if (latestBookingDto?.status === APPLICATION_CONSTANTS.SERVICE_REQUEST.COMPLETED) {
            effectiveStatus = APPLICATION_CONSTANTS.SERVICE_REQUEST.COMPLETED;
        }

        return {
            ...dto,
            status: effectiveStatus,
            category_name: record.category?.name,
            category_image: StorageUtil.getPublicUrl(record.category?.image) ?? null,
            subservice_name: record.subservice?.name ?? null,
            subservice_image: StorageUtil.getPublicUrl(record.subservice?.image) ?? null,
            address_details: addressDetails,
            customer_details: customerDetails,
            distance_km: distanceKm !== undefined ? distanceKm : null,
            matched_providers_count: providers.length,
            quotations_count: quotationsCount,
            latest_booking: latestBookingDto
        };
    }

    static toPersistence(data: CreateServiceRequestRepoDto) {
        let specificDateValue: Temporal.Instant | null = null;
        if (data.specificDate) {
            const dateObj = new Date(data.specificDate);
            specificDateValue = Temporal.Instant.fromEpochMilliseconds(dateObj.getTime());
        }

        const parseTime = (timeStr: string): Temporal.PlainTime => {
            const trimmed = timeStr.trim();
            const normalized = trimmed.length === 5 ? `${trimmed}:00` : trimmed;
            return Temporal.PlainTime.from(normalized);
        };

        return {
            customer_id: data.customerId as never,
            category_id: data.categoryId as never,
            subservice_id: data.subserviceId as never,
            title: data.title as never,
            description: data.description as never,
            urgency: data.urgency as never,
            specific_date: specificDateValue,
            address_id: data.selectedAddressId as never,
            available_time_from: parseTime(data.availableTimeFrom) as never,
            available_time_to: parseTime(data.availableTimeTo) as never,
            answers: data.answers ? (data.answers as never) : null,
            status: APPLICATION_CONSTANTS.SERVICE_REQUEST.PENDING as never,
            created_at: Temporal.Now.instant(),
            updated_at: Temporal.Now.instant()
        };
    }

    static toImagePersistence(serviceRequestId: string, imageKey: string, displayOrder: number) {
        return {
            service_request_id: serviceRequestId as never,
            image_key: imageKey as never,
            display_order: displayOrder,
            created_at: Temporal.Now.instant()
        };
    }

    static toUpdatePersistence(data: UpdateServiceRequestRepoDto): Record<string, unknown> {
        const updatePayload: Record<string, unknown> = {
            updated_at: Temporal.Now.instant()
        };

        const fieldTransforms: Partial<Record<keyof UpdateServiceRequestRepoDto, (val: unknown) => [string, unknown]>> = {
            title: (v) => [APPLICATION_CONSTANTS.SERVICE_REQUEST.TITLE, v],
            description: (v) => [APPLICATION_CONSTANTS.SERVICE_REQUEST.DESCRIPTION, v],
            categoryId: (v) => [APPLICATION_CONSTANTS.SERVICE_REQUEST.CATEGORY_ID, v],
            subserviceId: (v) => [APPLICATION_CONSTANTS.SERVICE_REQUEST.SUBSERVICE_ID, v],
            urgency: (v) => [APPLICATION_CONSTANTS.SERVICE_REQUEST.URGENCY, v],
            selectedAddressId: (v) => [APPLICATION_CONSTANTS.SERVICE_REQUEST.ADDRESS_ID, v],
            specificDate: (v) => [APPLICATION_CONSTANTS.SERVICE_REQUEST.SPECIFIC_DATE, v ? Temporal.Instant.fromEpochMilliseconds(new Date(v as string | number | Date).getTime()) : null],
            availableTimeFrom: (v) => {
                const trimmed = String(v).trim();
                return [APPLICATION_CONSTANTS.SERVICE_REQUEST.AVAILABLE_TIME_FROM, Temporal.PlainTime.from(trimmed.length === 5 ? `${trimmed}:00` : trimmed)];
            },
            availableTimeTo: (v) => {
                const trimmed = String(v).trim();
                return [APPLICATION_CONSTANTS.SERVICE_REQUEST.AVAILABLE_TIME_TO, Temporal.PlainTime.from(trimmed.length === 5 ? `${trimmed}:00` : trimmed)];
            },
            answers: (v) => [APPLICATION_CONSTANTS.SERVICE_REQUEST.ANSWERS, v]
        };

        for (const [key, value] of Object.entries(data)) {
            if (value !== undefined && key in fieldTransforms) {
                const transform = fieldTransforms[key as keyof UpdateServiceRequestRepoDto];
                if (transform) {
                    const [targetField, targetValue] = transform(value);
                    updatePayload[targetField] = targetValue;
                }
            }
        }

        return updatePayload;
    }
}
