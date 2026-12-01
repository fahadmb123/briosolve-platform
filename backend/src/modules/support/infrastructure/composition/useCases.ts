import { ISupportTicketRepository } from "../../domain/repositories/ISupportTicket.repository";
import { CreateTicketUseCase } from "../../application/use-cases/creation/createTicket.useCase";
import { GetMyTicketsUseCase } from "../../application/use-cases/creation/getMyTickets.useCase";
import { GetAdminTicketsUseCase } from "../../application/use-cases/management/getAdminTickets.useCase";
import { UpdateTicketStatusUseCase } from "../../application/use-cases/management/updateTicketStatus.useCase";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreateNotificationRequestDto } from "../../../notification/application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../../notification/application/dtos/response/notification-response.dto";
import { createSupportTicketRepository } from "./repositories";

export function createTicketUseCase(repo: ISupportTicketRepository): CreateTicketUseCase {
  return new CreateTicketUseCase(repo);
}

export function createGetMyTicketsUseCase(repo?: ISupportTicketRepository): GetMyTicketsUseCase {
  const repository = repo || createSupportTicketRepository();
  return new GetMyTicketsUseCase(repository);
}

export function createGetAdminTicketsUseCase(repo: ISupportTicketRepository): GetAdminTicketsUseCase {
  return new GetAdminTicketsUseCase(repo);
}

export function createUpdateTicketStatusUseCase(
  repo: ISupportTicketRepository,
  createNotificationUseCase?: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>
): UpdateTicketStatusUseCase {
  return new UpdateTicketStatusUseCase(repo, createNotificationUseCase);
}
