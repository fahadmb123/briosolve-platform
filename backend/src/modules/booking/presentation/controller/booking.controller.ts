import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetBookingByIdInputDto, GetCustomerBookingsInputDto, GetProviderBookingsInputDto } from "../../application/dtos/request/get-booking.dto";
import { GetAdminBookingsInputDto } from "../../domain/repositories/IBookingRepository";
import { UpdateBookingStatusInputDto, AdminUpdateBookingStatusInputDto } from "../../application/dtos/request/update-booking-status.dto";
import { ReportServiceMismatchInputDto, ResolveServiceMismatchInputDto } from "../../application/dtos/request/mismatch-report.dto";
import { BookingResponseDto } from "../../application/dtos/response/booking-response.dto";
import { CustomerBookingsResponseDto } from "../../application/dtos/response/customer-bookings-response.dto";
import { ProviderBookingsResponseDto } from "../../application/dtos/response/provider-bookings-response.dto";
import { AdminBookingsResponseDto } from "../../application/dtos/response/admin-bookings-response.dto";
import { TYPE_NAMES, BOOKING_ACTIONS } from "../../../../shared/constants/domain";

export class BookingController extends BaseController {
    constructor(
        private readonly _getBookingByIdUseCase: IUseCase<GetBookingByIdInputDto, BookingResponseDto>,
        private readonly _getCustomerBookingsUseCase: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
        private readonly _getProviderBookingsUseCase: IUseCase<GetProviderBookingsInputDto, ProviderBookingsResponseDto>,
        private readonly _updateBookingStatusUseCase: IUseCase<UpdateBookingStatusInputDto, BookingResponseDto>,
        private readonly _reportServiceMismatchUseCase: IUseCase<ReportServiceMismatchInputDto, BookingResponseDto>,
        private readonly _resolveServiceMismatchUseCase: IUseCase<ResolveServiceMismatchInputDto, BookingResponseDto>,
        private readonly _getAdminBookingsUseCase: IUseCase<GetAdminBookingsInputDto, AdminBookingsResponseDto>,
        private readonly _adminUpdateBookingStatusUseCase: IUseCase<AdminUpdateBookingStatusInputDto, BookingResponseDto>
    ) {
        super();
    }

    adminUpdateStatus = async (req: Request, res: Response) => {
        const bookingId = req.params.id as string;
        const { status, reason } = req.body;

        const response = await this._adminUpdateBookingStatusUseCase.execute({
            bookingId,
            status,
            reason
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.BOOKING.BOOKING_STATUS_UPDATED_BY_ADMIN_SUCCESSFULLY, response, 200);
    };

    getAdminBookings = async (req: Request, res: Response) => {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = req.query.search as string | undefined;
        const status = req.query.status as string | undefined;
        const paymentStatus = req.query.paymentStatus as string | undefined;

        const response = await this._getAdminBookingsUseCase.execute({
            page,
            limit,
            search,
            status,
            paymentStatus
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.BOOKING.ADMIN_BOOKINGS_RETRIEVED_SUCCESSFULLY, response, 200);
    };

    getById = async (req: Request, res: Response) => {
        const userId = req.user?.userId;
        const bookingId = req.params.id as string;

        const response = await this._getBookingByIdUseCase.execute({
            bookingId,
            userId: userId!
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.BOOKING.BOOKING_RETRIEVED_SUCCESSFULLY, response, 200);
    };

    getCustomerBookings = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 50;
        const search = req.query.search as string | undefined;
        const status = req.query.status as string | undefined;

        const response = await this._getCustomerBookingsUseCase.execute({
            customerId: customerId!,
            page,
            limit,
            search,
            status
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.BOOKING.CUSTOMER_BOOKINGS_RETRIEVED_SUCCESSFULLY, response, 200);
    };

    getProviderBookings = async (req: Request, res: Response) => {
        const providerId = req.user?.userId;
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 50;
        const search = req.query.search as string | undefined;
        const status = req.query.status as string | undefined;

        const response = await this._getProviderBookingsUseCase.execute({
            providerId: providerId!,
            page,
            limit,
            search,
            status
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.BOOKING.PROVIDER_BOOKINGS_RETRIEVED_SUCCESSFULLY, response, 200);
    };

    updateStatus = async (req: Request, res: Response) => {
        const userId = req.user?.userId;
        const bookingId = req.params.id as string;
        const { status, notes, totalAmount } = req.body;

        const response = await this._updateBookingStatusUseCase.execute({
            bookingId,
            userId: userId!,
            status,
            notes,
            totalAmount: totalAmount !== undefined ? Number(totalAmount) : undefined
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.BOOKING.BOOKING_STATUS_UPDATED_SUCCESSFULLY, response, 200);
    };

    reportMismatch = async (req: Request, res: Response) => {
        const providerUserId = req.user?.userId;
        const bookingId = req.params.id as string;
        const { diagnosis, suggestedCategory, suggestedCategoryId, visitFee } = req.body;

        const response = await this._reportServiceMismatchUseCase.execute({
            bookingId,
            providerUserId: providerUserId!,
            diagnosis,
            visitFee: typeof visitFee === TYPE_NAMES.NUMBER ? visitFee : (visitFee ? Number(visitFee) : undefined),
            suggestedCategory,
            suggestedCategoryId
        });

        return this.sendSuccess(res, RESPONSE_MESSAGES.BOOKING.SCOPE_MISMATCH_REPORT_SUBMITTED_TO_CUSTOMER, response, 200);
    };

    resolveMismatch = async (req: Request, res: Response) => {
        const customerId = req.user?.userId;
        const bookingId = req.params.id as string;
        const { action } = req.body;

        const response = await this._resolveServiceMismatchUseCase.execute({
            bookingId,
            customerId: customerId!,
            action
        });

        return this.sendSuccess(res, action === BOOKING_ACTIONS.ACCEPT ? RESPONSE_MESSAGES.BOOKING.DIAGNOSIS_ACCEPTED_AND_BOOKING_CLOSED : RESPONSE_MESSAGES.BOOKING.DIAGNOSIS_REPORT_DECLINED, response, 200);
    };
}
