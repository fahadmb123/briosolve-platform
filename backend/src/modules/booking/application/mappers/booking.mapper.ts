import { Temporal } from "@js-temporal/polyfill";
import { Booking, BookingStatus, BookingPaymentStatus } from "../../domain/entities/booking.entity";
import { BookingDetails, BookingListResult, CancellationPolicyDetails } from "../../domain/repositories/IBookingRepository";
import { CreateBookingInputDto, CreateBookingRepoDto } from "../dtos/request/create-booking.dto";
import { UpdateBookingRepoDto } from "../dtos/request/update-booking-status.dto";
import { BookingResponseDto, BookingStatusHistoryItem, MismatchReport } from "../dtos/response/booking-response.dto";
import { CustomerBookingsResponseDto, BookingCountsDto } from "../dtos/response/customer-bookings-response.dto";
import { ProviderBookingsResponseDto } from "../dtos/response/provider-bookings-response.dto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export const BookingStatusToTitle = {
    "CONFIRMED": APPLICATION_CONSTANTS.BOOKING.CONFIRMED,
    "EN_ROUTE": APPLICATION_CONSTANTS.BOOKING.ON_THE_WAY,
    "INSPECTION": APPLICATION_CONSTANTS.BOOKING.INSPECTION_FINISHED,
    "IN_PROGRESS": APPLICATION_CONSTANTS.BOOKING.IN_THE_PROGRESS,
    "PAYMENT_PENDING": APPLICATION_CONSTANTS.BOOKING.PAYMENT_PENDING,
    "COMPLETED": APPLICATION_CONSTANTS.BOOKING.COMPLETED,
    "CANCELLED": APPLICATION_CONSTANTS.BOOKING.CANCELLED,
    "CLOSED": APPLICATION_CONSTANTS.BOOKING.CLOSED_DIAGNOSIS_SETTLED
};

export function calculateCancellationPolicy(params: {
    role: "CUSTOMER" | "PROVIDER";
    status: BookingStatus;
    quotationType?: string | null;
    advancePaid: number;
    cancellationsUsed: number;
    maxAllowedCancellations?: number;
}): CancellationPolicyDetails {
    const maxAllowed = params.maxAllowedCancellations ?? 2;
    const advance = Math.max(0, params.advancePaid);

    if (params.role === USER_ROLES.PROVIDER) {
        return {
            cancellationsUsed: params.cancellationsUsed,
            maxAllowedCancellations: maxAllowed,
            totalAdvancePaid: advance,
            refundableAmount: advance,
            cancellationFee: 0,
            isFullRefund: true,
            policyStatus: params.cancellationsUsed >= maxAllowed
                ? APPLICATION_CONSTANTS.BOOKING.LIMIT_EXCEEDED
                : params.cancellationsUsed === 1
                    ? APPLICATION_CONSTANTS.BOOKING.FINAL_FREE_CANCELLATION
                    : APPLICATION_CONSTANTS.BOOKING.FREE_CANCELLATION,
            policyMessage: params.cancellationsUsed >= maxAllowed
                ? APPLICATION_CONSTANTS.BOOKING.YOU_HAVE_REACHED_YOUR_2_CANCELLATION_LIMIT
                : params.cancellationsUsed === 1
                    ? APPLICATION_CONSTANTS.BOOKING.THIS_IS_YOUR_FINAL_PERMITTED_CANCELLATION
                    : APPLICATION_CONSTANTS.BOOKING.THIS_WILL_BE_RECORDED_AS_YOUR_1ST_CANCELLATION_M
        };
    }

    if (params.status === APPLICATION_CONSTANTS.BOOKING.EN_ROUTE) {
        const isFixed = params.quotationType === APPLICATION_CONSTANTS.BOOKING.FIXED;
        const fee = isFixed
            ? Math.min(advance, Math.max(100, Math.round(advance * 0.3)))
            : advance;
        const refund = Math.max(0, advance - fee);
        return {
            cancellationsUsed: params.cancellationsUsed,
            maxAllowedCancellations: maxAllowed,
            totalAdvancePaid: advance,
            refundableAmount: refund,
            cancellationFee: fee,
            isFullRefund: refund === advance,
            policyStatus: APPLICATION_CONSTANTS.BOOKING.EN_ROUTE_FEE,
            policyMessage: isFixed
                ? `Technician is on the way. A travel fee of ₹${fee.toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)} will be deducted, and ₹${refund.toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)} will be refunded to your wallet.`
                : `Technician is on the way. The visiting fee of ₹${fee.toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)} is non-refundable to compensate the technician's travel.`
        };
    }

    if (params.cancellationsUsed >= maxAllowed) {
        const isFixed = params.quotationType === APPLICATION_CONSTANTS.BOOKING.FIXED;
        const fee = isFixed
            ? Math.round(advance * 0.5)
            : advance;
        const refund = Math.max(0, advance - fee);
        return {
            cancellationsUsed: params.cancellationsUsed,
            maxAllowedCancellations: maxAllowed,
            totalAdvancePaid: advance,
            refundableAmount: refund,
            cancellationFee: fee,
            isFullRefund: false,
            policyStatus: APPLICATION_CONSTANTS.BOOKING.LIMIT_EXCEEDED,
            policyMessage: isFixed
                ? `You have exceeded your 2 free cancellations. A 50% cancellation fee of ₹${fee.toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)} is deducted, and ₹${refund.toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)} will be refunded.`
                : `You have exceeded your 2 free cancellations. The advance payment of ₹${advance.toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)} is non-refundable to compensate the technician.`
        };
    }

    if (params.cancellationsUsed === 1) {
        return {
            cancellationsUsed: 1,
            maxAllowedCancellations: maxAllowed,
            totalAdvancePaid: advance,
            refundableAmount: advance,
            cancellationFee: 0,
            isFullRefund: true,
            policyStatus: APPLICATION_CONSTANTS.BOOKING.FINAL_FREE_CANCELLATION,
            policyMessage: `This is your 2nd and final free cancellation. You will receive a 100% full refund of ₹${advance.toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)}. Future cancellations will incur non-refundable deductions.`
        };
    }

    return {
        cancellationsUsed: 0,
        maxAllowedCancellations: maxAllowed,
        totalAdvancePaid: advance,
        refundableAmount: advance,
        cancellationFee: 0,
        isFullRefund: true,
        policyStatus: APPLICATION_CONSTANTS.BOOKING.FREE_CANCELLATION,
        policyMessage: `You have 1 free cancellation remaining. You will receive a 100% full refund of ₹${advance.toLocaleString(APPLICATION_CONSTANTS.BOOKING.EN_IN)} into your wallet.`
    };
}

export class BookingMapper {
    static toCreateRepoDto(data: {
        serviceRequestId: string;
        quotationId: string;
        customerId: string;
        providerId: string;
        totalAmount?: number;
        amount?: number;
        platformFee?: number;
        advanceAmount?: number;
        scheduledDate?: Date | string | null;
        scheduledTime?: string | null;
        paymentId?: string | null;
        orderId?: string | null;
        notes?: string | null;
    }): CreateBookingRepoDto {
        const baseAmount = data.amount ?? (data.totalAmount ? Math.round(data.totalAmount / 1.05) : 0);
        const platformFee = data.platformFee ?? Math.round(baseAmount * 0.05);
        const totalAmount = data.totalAmount ?? (baseAmount + platformFee);
        const advanceAmount = data.advanceAmount !== undefined ? data.advanceAmount : totalAmount;

        const dateSuffix = Date.now().toString(36).toUpperCase();
        const randomPart = Math.floor(1000 + Math.random() * 9000);
        const bookingNumber = `BK-${dateSuffix}-${randomPart}`;

        const scheduledDateObj = data.scheduledDate
            ? (data.scheduledDate instanceof Date ? data.scheduledDate : new Date(data.scheduledDate))
            : null;

        return {
            bookingNumber,
            serviceRequestId: data.serviceRequestId,
            quotationId: data.quotationId,
            customerId: data.customerId,
            providerId: data.providerId,
            totalAmount,
            platformFee,
            advanceAmount,
            status: APPLICATION_CONSTANTS.BOOKING.CONFIRMED_2,
            paymentStatus: APPLICATION_CONSTANTS.BOOKING.ADVANCE_PAID,
            scheduledDate: scheduledDateObj,
            scheduledTime: data.scheduledTime ?? null,
            paymentId: data.paymentId ?? null,
            orderId: data.orderId ?? null,
            notes: data.notes ?? null
        };
    }

    static fromInputToCreateRepoDto(input: CreateBookingInputDto): CreateBookingRepoDto {
        return this.toCreateRepoDto(input);
    }

    static toDomain(record: Record<string, unknown>): Booking {
        const parseDate = (val: unknown): Date => {
            if (!val) return new Date();
            if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
                const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
                return new Date(Number(epoch));
            }
            return new Date(val as string | number | Date);
        };

        const parseNullableDate = (val: unknown): Date | null => {
            if (!val) return null;
            if (typeof val === "object" && val !== null && "epochMilliseconds" in val) {
                const epoch = (val as { epochMilliseconds: bigint | number }).epochMilliseconds;
                return new Date(Number(epoch));
            }
            return new Date(val as string | number | Date);
        };

        const createdDate = parseDate(record.created_at);
        const updatedDate = parseDate(record.updated_at);
        const scheduledDate = parseNullableDate(record.scheduled_date);

        return new Booking(
            record.id as string,
            record.booking_number as string,
            record.service_request_id as string,
            record.quotation_id as string,
            record.customer_id as string,
            record.provider_id as string,
            Number(record.total_amount),
            Number(record.platform_fee),
            record.status as BookingStatus,
            scheduledDate,
            (record.scheduled_time as string | null) ?? null,
            (record.payment_id as string | null) ?? null,
            (record.order_id as string | null) ?? null,
            (record.notes as string | null) ?? null,
            createdDate,
            updatedDate,
            (record.payment_status as BookingPaymentStatus) || (record.status === APPLICATION_CONSTANTS.BOOKING.COMPLETED_2 ? APPLICATION_CONSTANTS.BOOKING.PAID : record.status === APPLICATION_CONSTANTS.BOOKING.CANCELLED_2 ? APPLICATION_CONSTANTS.BOOKING.REFUNDED : APPLICATION_CONSTANTS.BOOKING.ADVANCE_PAID),
            record.advance_amount !== undefined && record.advance_amount !== null && Number(record.advance_amount) > 0
                ? Number(record.advance_amount)
                : Number(record.total_amount)
        );
    }

    static toResponseDto(
        source: BookingDetails | Booking,
        extra?: {
            serviceRequestTitle?: string | null;
            providerBusinessName?: string | null;
            providerName?: string | null;
            providerUserId?: string | null;
            providerAvatar?: string | null;
            providerExperience?: string | null;
            providerCompletedJobs?: number | null;
            providerBio?: string | null;
            providerRating?: number | null;
            providerReviewCount?: number | null;
            customerName?: string | null;
            customerAvatar?: string | null;
            quotationType?: string | null;
            requiresInspection?: boolean;
            statusHistory?: BookingStatusHistoryItem[];
            providerCancellationsCount?: number;
            maxAllowedCancellations?: number;
            cancellationPolicy?: CancellationPolicyDetails;
        }
    ): BookingResponseDto {
        const isDetails = "booking" in source;
        const entity: Booking = isDetails ? source.booking : source;
        const details = isDetails ? source : null;

        let parsedHistory: BookingStatusHistoryItem[] | undefined = undefined;
        let displayNotes = entity.notes;
        let mismatchReport: MismatchReport | null = null;

        if (entity.notes) {
            try {
                const parsed = JSON.parse(entity.notes);
                if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === "object" && "status" in parsed[0]) {
                    parsedHistory = parsed;
                    const latest = parsed[parsed.length - 1];
                    displayNotes = latest.note;
                } else if (typeof parsed === "object" && parsed !== null) {
                    if (parsed.mismatchReport) {
                        mismatchReport = parsed.mismatchReport;
                    }
                    if (Array.isArray(parsed.history) && parsed.history.length > 0) {
                        parsedHistory = parsed.history;
                        const latest = parsed.history[parsed.history.length - 1];
                        displayNotes = latest?.note || displayNotes;
                    }
                }
            } catch {
                parsedHistory = undefined;
                displayNotes = entity.notes;
            }
        }

        const isFixed = (details?.quotationType ?? extra?.quotationType) === APPLICATION_CONSTANTS.BOOKING.FIXED;
        const isFinalConfirmed = isFixed || entity.status === APPLICATION_CONSTANTS.BOOKING.PAYMENT_PENDING_2 || entity.status === APPLICATION_CONSTANTS.BOOKING.COMPLETED_2;

        const resolvedAdvance = isFixed
            ? entity.total_amount
            : (entity.advance_amount && entity.advance_amount > 0
                ? entity.advance_amount
                : (details?.quoteAmount
                    ? Math.round(Number(details.quoteAmount) * 1.05)
                    : entity.total_amount));

        const resolvedRemaining = isFixed
            ? 0
            : isFinalConfirmed
                ? Math.max(0, entity.total_amount - resolvedAdvance)
                : 0;

        const resolvedPaymentStatus = isFixed || entity.status === APPLICATION_CONSTANTS.BOOKING.COMPLETED_2
            ? APPLICATION_CONSTANTS.BOOKING.PAID
            : (entity.payment_status || APPLICATION_CONSTANTS.BOOKING.ADVANCE_PAID);

        return {
            id: entity.id,
            bookingNumber: entity.booking_number,
            serviceRequestId: entity.service_request_id,
            quotationId: entity.quotation_id,
            customerId: entity.customer_id,
            providerId: entity.provider_id,
            totalAmount: entity.total_amount,
            platformFee: entity.platform_fee,
            advanceAmount: resolvedAdvance,
            remainingAmount: resolvedRemaining,
            status: entity.status,
            paymentStatus: resolvedPaymentStatus,
            scheduledDate: entity.scheduled_date ? entity.scheduled_date.toISOString() : null,
            scheduledTime: entity.scheduled_time,
            paymentId: entity.payment_id,
            orderId: entity.order_id,
            notes: displayNotes,
            createdAt: entity.created_at.toISOString(),
            updatedAt: entity.updated_at.toISOString(),
            serviceRequestTitle: details?.serviceRequestTitle ?? extra?.serviceRequestTitle ?? null,
            categoryName: details?.categoryName ?? null,
            addressText: details?.addressText ?? null,
            providerBusinessName: details?.providerBusinessName ?? extra?.providerBusinessName ?? null,
            providerName: details?.providerName ?? extra?.providerName ?? null,
            providerEmail: details?.providerEmail ?? null,
            providerPhone: details?.providerPhone ?? null,
            providerUserId: details?.providerUserId ?? extra?.providerUserId ?? null,
            providerAvatar: details?.providerAvatar ?? extra?.providerAvatar ?? null,
            providerExperience: details?.providerExperience ?? extra?.providerExperience ?? null,
            providerCompletedJobs: details?.providerCompletedJobs ?? extra?.providerCompletedJobs ?? null,
            providerBio: details?.providerBio ?? extra?.providerBio ?? null,
            providerRating: details?.providerRating ?? extra?.providerRating ?? null,
            providerReviewCount: details?.providerReviewCount ?? extra?.providerReviewCount ?? null,
            customerName: details?.customerName ?? extra?.customerName ?? null,
            customerAvatar: details?.customerAvatar ?? extra?.customerAvatar ?? null,
            customerEmail: details?.customerEmail ?? null,
            customerPhone: details?.customerPhone ?? null,
            quotationType: details?.quotationType ?? extra?.quotationType ?? null,
            requiresInspection: details?.requiresInspection ?? extra?.requiresInspection ?? false,
            quoteAmount: details?.quoteAmount ?? null,
            isFinalConfirmed,
            statusHistory: parsedHistory || details?.statusHistory,
            providerCancellationsCount: details?.providerCancellationsCount ?? extra?.providerCancellationsCount ?? 0,
            maxAllowedCancellations: details?.maxAllowedCancellations ?? extra?.maxAllowedCancellations ?? 2,
            mismatchReport: mismatchReport || details?.mismatchReport || null,
            isReviewed: details?.isReviewed ?? (extra as { isReviewed?: boolean } | undefined)?.isReviewed ?? false,
            cancellationPolicy: details?.cancellationPolicy ?? extra?.cancellationPolicy ?? calculateCancellationPolicy({
                role: USER_ROLES.CUSTOMER,
                status: entity.status,
                quotationType: details?.quotationType ?? extra?.quotationType ?? null,
                advancePaid: resolvedAdvance,
                cancellationsUsed: details?.providerCancellationsCount ?? extra?.providerCancellationsCount ?? 0,
                maxAllowedCancellations: details?.maxAllowedCancellations ?? extra?.maxAllowedCancellations ?? 2
            })
        };
    }

    static toCustomerBookingsResponseDto(
        input: BookingListResult | BookingDetails[]
    ): CustomerBookingsResponseDto {
        if (Array.isArray(input)) {
            const counts: BookingCountsDto = {
                ALL: input.length,
                CONFIRMED: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.CONFIRMED_2).length,
                EN_ROUTE: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.EN_ROUTE).length,
                INSPECTION: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.INSPECTION).length,
                IN_PROGRESS: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.IN_PROGRESS).length,
                PAYMENT_PENDING: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.PAYMENT_PENDING_2).length,
                COMPLETED: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.COMPLETED_2).length,
                CLOSED: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.CLOSED).length,
                CANCELLED: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.CANCELLED_2).length
            };
            return {
                bookings: input.map((item) => this.toResponseDto(item)),
                total: input.length,
                counts
            };
        }
        return {
            bookings: input.bookings.map((item) => this.toResponseDto(item)),
            total: input.total,
            counts: input.counts
        };
    }

    static toProviderBookingsResponseDto(
        input: BookingListResult | BookingDetails[]
    ): ProviderBookingsResponseDto {
        if (Array.isArray(input)) {
            const counts: BookingCountsDto = {
                ALL: input.length,
                CONFIRMED: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.CONFIRMED_2).length,
                EN_ROUTE: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.EN_ROUTE).length,
                INSPECTION: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.INSPECTION).length,
                IN_PROGRESS: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.IN_PROGRESS).length,
                PAYMENT_PENDING: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.PAYMENT_PENDING_2).length,
                COMPLETED: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.COMPLETED_2).length,
                CLOSED: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.CLOSED).length,
                CANCELLED: input.filter((b) => b.booking.status === APPLICATION_CONSTANTS.BOOKING.CANCELLED_2).length
            };
            return {
                bookings: input.map((item) => this.toResponseDto(item)),
                total: input.length,
                counts
            };
        }
        return {
            bookings: input.bookings.map((item) => this.toResponseDto(item)),
            total: input.total,
            counts: input.counts
        };
    }

    static toPersistence(data: CreateBookingRepoDto) {
        let scheduledInstant: Temporal.Instant | null = null;
        if (data.scheduledDate) {
            const dateObj = data.scheduledDate instanceof Date ? data.scheduledDate : new Date(data.scheduledDate);
            scheduledInstant = Temporal.Instant.fromEpochMilliseconds(dateObj.getTime());
        }

        return {
            booking_number: data.bookingNumber,
            service_request_id: data.serviceRequestId,
            quotation_id: data.quotationId,
            customer_id: data.customerId,
            provider_id: data.providerId,
            total_amount: data.totalAmount.toString(),
            platform_fee: data.platformFee.toString(),
            advance_amount: (data.advanceAmount !== undefined ? data.advanceAmount : data.totalAmount).toString(),
            status: data.status || APPLICATION_CONSTANTS.BOOKING.CONFIRMED_2,
            payment_status: data.paymentStatus || APPLICATION_CONSTANTS.BOOKING.ADVANCE_PAID,
            scheduled_date: scheduledInstant,
            scheduled_time: data.scheduledTime ?? null,
            payment_id: data.paymentId ?? null,
            order_id: data.orderId ?? null,
            notes: data.notes ?? null
        };
    }

    static toUpdatePersistence(data: UpdateBookingRepoDto) {
        const payload: Record<string, unknown> = {};
        if (data.status) {
            payload.status = data.status;
        }
        if (data.paymentStatus) {
            payload.payment_status = data.paymentStatus;
        }
        if (data.totalAmount !== undefined) {
            payload.total_amount = data.totalAmount.toString();
            payload.platform_fee = Math.round(data.totalAmount * (0.05 / 1.05)).toString();
        }
        if (data.notes !== undefined) {
            payload.notes = data.notes;
        }
        return payload;
    }
}
