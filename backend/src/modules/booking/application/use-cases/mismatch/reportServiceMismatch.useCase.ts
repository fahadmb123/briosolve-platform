import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { IBookingRepository } from "../../../domain/repositories/IBookingRepository";
import { IProviderRepository } from "../../../../user-management/domain/repositories/IProviderRepository";
import { ReportServiceMismatchInputDto } from "../../dtos/request/mismatch-report.dto";
import { BookingResponseDto, BookingStatusHistoryItem, MismatchReport } from "../../dtos/response/booking-response.dto";
import { BookingMapper } from "../../mappers/booking.mapper";
import { CreateNotificationRequestDto } from "../../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class ReportServiceMismatchUseCase implements IUseCase<ReportServiceMismatchInputDto, BookingResponseDto> {
    constructor(
        private readonly _bookingRepository: IBookingRepository,
        private readonly _providerRepository: IProviderRepository,
        private readonly _createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
    ) {}

    async execute(input: ReportServiceMismatchInputDto): Promise<BookingResponseDto> {
        const details = await this._bookingRepository.findDetailsById(input.bookingId);
        if (!details) {
            throw new ApplicationError(ERROR_CODES.BOOKING_NOT_FOUND, ERROR_MESSAGES.BOOKING.BOOKING_NOT_FOUND, ERROR_KINDS.NOT_FOUND);
        }

        const profile = await this._providerRepository.findById(details.booking.provider_id);
        if (!profile || profile.user_id !== input.providerUserId) {
            throw new ApplicationError(ERROR_CODES.FORBIDDEN, ERROR_MESSAGES.BOOKING.YOU_ARE_NOT_AUTHORIZED_TO_UPDATE_THIS_BOOKING, ERROR_KINDS.AUTHENTICATION);
        }

        const allowedStatuses: readonly string[] = [APPLICATION_CONSTANTS.BOOKING.EN_ROUTE, APPLICATION_CONSTANTS.BOOKING.INSPECTION];
        if (!allowedStatuses.includes(details.booking.status)) {
            throw new ApplicationError(ERROR_CODES.INVALID_STATE, `Cannot report scope mismatch for booking with status ${details.booking.status}`, ERROR_KINDS.VALIDATION);
        }

        if (!input.diagnosis || !input.diagnosis.trim()) {
            throw new ApplicationError(ERROR_CODES.DIAGNOSIS_REQUIRED, ERROR_MESSAGES.BOOKING.PLEASE_PROVIDE_A_DETAILED_DIAGNOSIS_OF_THE_ISSUE, ERROR_KINDS.VALIDATION);
        }

        const qType = String(details.quotationType || APPLICATION_CONSTANTS.BOOKING.EMPTY).toUpperCase();
        const isFixed = qType === APPLICATION_CONSTANTS.BOOKING.FIXED || (!details.requiresInspection && qType !== APPLICATION_CONSTANTS.BOOKING.INSPECTION_REQUIRED && qType !== APPLICATION_CONSTANTS.BOOKING.ESTIMATED);
        const advanceAmount = isFixed
            ? Number(details.booking.total_amount || 0)
            : (details.quoteAmount
                ? Math.round(Number(details.quoteAmount) * 1.05)
                : (details.booking.advance_amount && details.booking.advance_amount > 0
                    ? Number(details.booking.advance_amount)
                    : Number(details.booking.total_amount || 0)));

        const defaultVisitFee = Math.min(advanceAmount, 250);
        let visitFee = defaultVisitFee;
        if (typeof input.visitFee === "number" && !isNaN(input.visitFee) && input.visitFee >= 0) {
            visitFee = Math.min(advanceAmount, Math.round(input.visitFee));
        }
        const refundAmount = Math.max(0, advanceAmount - visitFee);

        const mismatchReport: MismatchReport = {
            status: APPLICATION_CONSTANTS.BOOKING.PENDING,
            diagnosis: input.diagnosis.trim(),
            suggestedCategory: input.suggestedCategory?.trim() || null,
            suggestedCategoryId: input.suggestedCategoryId || null,
            visitFee,
            refundAmount,
            reportedAt: new Date().toISOString()
        };

        let history: BookingStatusHistoryItem[] = [];
        if (details.booking.notes) {
            try {
                const parsed = JSON.parse(details.booking.notes);
                if (Array.isArray(parsed)) {
                    history = parsed;
                } else if (typeof parsed === "object" && parsed !== null) {
                    if (Array.isArray(parsed.history)) {
                        history = parsed.history;
                    }
                }
            } catch {}
        }

        history.push({
            status: details.booking.status,
            note: `Technician reported service scope mismatch: "${input.diagnosis.trim()}"`,
            timestamp: new Date().toISOString(),
            authorName: profile.business_name || APPLICATION_CONSTANTS.BOOKING.PROVIDER
        });

        const serializedNotes = JSON.stringify({
            history,
            mismatchReport
        });

        await this._bookingRepository.update(details.booking.id, {
            notes: serializedNotes
        });

        if (this._createNotificationUseCase) {
            await this._createNotificationUseCase.execute({
                recipientId: details.booking.customer_id,
                type: APPLICATION_CONSTANTS.BOOKING.SERVICE_MISMATCH_REPORTED,
                title: APPLICATION_CONSTANTS.BOOKING.TECHNICIAN_DIAGNOSED_A_DIFFERENT_ISSUE,
                title_code: APPLICATION_CONSTANTS.BOOKING.SERVICE_MISMATCH_REPORTED,
                message: `Booking #${details.booking.booking_number}: Technician reported that your issue requires a different service. Please review the diagnosis.`
            }).catch(() => null);
        }

        const updatedDetails = await this._bookingRepository.findDetailsById(details.booking.id);
        return BookingMapper.toResponseDto(updatedDetails || details);
    }
}
