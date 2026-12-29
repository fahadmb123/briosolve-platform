import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ISupportTicketRepository } from "../../../domain/repositories/ISupportTicket.repository";
import { CreateTicketRequestDto } from "../../dtos/request/create-ticket.dto";
import { TicketResponseDto } from "../../dtos/response/ticket-response.dto";
import { SupportTicketMapper } from "../../mappers/support-ticket.mapper";
import { ERROR_CODES, ERROR_KINDS } from "../../../../../shared/constants/http";
import { ERROR_MESSAGES } from "../../../../../shared/constants/errors";

export class CreateTicketUseCase implements IUseCase<CreateTicketRequestDto, TicketResponseDto> {
  constructor(private readonly _ticketRepository: ISupportTicketRepository) {}

  async execute(input: CreateTicketRequestDto): Promise<TicketResponseDto> {
    if (!input.description || !input.description.trim()) {
      throw new ApplicationError(ERROR_CODES.MISSING_DESCRIPTION, ERROR_MESSAGES.SUPPORT.TICKET_DESCRIPTION_IS_REQUIRED, ERROR_KINDS.VALIDATION);
    }
    if (!input.subject || !input.subject.trim()) {
      throw new ApplicationError(ERROR_CODES.MISSING_SUBJECT, ERROR_MESSAGES.SUPPORT.TICKET_SUBJECT_IS_REQUIRED, ERROR_KINDS.VALIDATION);
    }

    const createdTicket = await this._ticketRepository.createTicket(input);
    return SupportTicketMapper.toDto(createdTicket);
  }
}
