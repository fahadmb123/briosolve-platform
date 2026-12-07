import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { BaseController } from "../../../../shared/base/controller/baseController";
import type { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreateTicketRequestDto } from "../../application/dtos/request/create-ticket.dto";
import { UpdateTicketStatusRequestDto } from "../../application/dtos/request/update-ticket-status.dto";
import { TicketResponseDto } from "../../application/dtos/response/ticket-response.dto";
import { GetMyTicketsRequestDto, UserTicketsResponseDto } from "../../application/use-cases/creation/getMyTickets.useCase";
import { GetAdminTicketsRequestDto, AdminTicketsResponseDto } from "../../application/use-cases/management/getAdminTickets.useCase";

export class SupportController extends BaseController {
  constructor(
    private readonly _createTicketUseCase: IUseCase<CreateTicketRequestDto, TicketResponseDto>,
    private readonly _getMyTicketsUseCase: IUseCase<GetMyTicketsRequestDto, UserTicketsResponseDto>,
    private readonly _getAdminTicketsUseCase: IUseCase<GetAdminTicketsRequestDto, AdminTicketsResponseDto>,
    private readonly _updateTicketStatusUseCase: IUseCase<UpdateTicketStatusRequestDto, TicketResponseDto>
  ) {
    super();
  }

  createTicket = async (req: Request, res: Response) => {
      const userId = req.user?.userId;
      const role = (req.user?.role || "CUSTOMER") as "CUSTOMER" | "PROVIDER";
      const {
    targetType,
    targetId,
    targetNumber,
    bookingId,
    bookingNumber,
    serviceTitle,
    category,
    categoryLabel,
    subject,
    description,
    metadata,
    authorName
      } = req.body;

      const resolvedTargetType = targetType || (bookingId || bookingNumber ? "BOOKING" : "GENERAL");
      const resolvedTargetId = targetId || bookingId || null;
      const resolvedTargetNumber = targetNumber || bookingNumber || null;
      const resolvedMetadata = {
    ...(metadata || {}),
    ...(serviceTitle ? { serviceTitle } : {})
      };

      const response = await this._createTicketUseCase.execute({
    creatorId: userId!,
    creatorRole: role,
    targetType: resolvedTargetType,
    targetId: resolvedTargetId,
    targetNumber: resolvedTargetNumber,
    category: category || "GENERAL_INQUIRY",
    categoryLabel: categoryLabel || "General Inquiry",
    subject,
    description,
    metadata: resolvedMetadata,
    authorName: authorName || (role === "PROVIDER" ? "Provider" : "Customer")
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.SUPPORT.TICKET_CREATED_SUCCESSFULLY, response, 201);
  };

  getMyTickets = async (req: Request, res: Response) => {
      const userId = req.user?.userId;
      const status = req.query.status as string | undefined;
      const search = req.query.search as string | undefined;
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 50;

      const response = await this._getMyTicketsUseCase.execute({
    userId: userId!,
    status,
    search,
    page,
    limit
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.SUPPORT.TICKETS_RETRIEVED_SUCCESSFULLY, response, 200);
  };

  getAdminTickets = async (req: Request, res: Response) => {
      const status = req.query.status as string | undefined;
      const category = req.query.category as string | undefined;
      const search = req.query.search as string | undefined;
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 50;

      const response = await this._getAdminTicketsUseCase.execute({
    status,
    category,
    search,
    page,
    limit
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.SUPPORT.ADMIN_TICKETS_RETRIEVED_SUCCESSFULLY, response, 200);
  };

  updateTicketStatus = async (req: Request, res: Response) => {
      const ticketId = req.params.id as string;
      const adminId = req.user?.userId;
      const { status, resolutionNote } = req.body;

      const response = await this._updateTicketStatusUseCase.execute({
    ticketId,
    status,
    resolutionNote,
    adminId
      });

      return this.sendSuccess(res, RESPONSE_MESSAGES.SUPPORT.TICKET_STATUS_UPDATED_SUCCESSFULLY, response, 200);
  };
}
