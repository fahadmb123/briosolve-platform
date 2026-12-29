import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { createTicketSchema } from "../schemas/create-ticket.schema";
import { updateTicketStatusSchema } from "../schemas/update-ticket-status.schema";
import { SupportRouteDependencies } from "../types/support.route.dependencies";
import { SUPPORT_ROUTES } from "../constants/support.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";

export function buildSupportRoute(controller: SupportRouteDependencies): Router {
  const router = Router();

  router.get(SUPPORT_ROUTES.TICKETS_MY, authMiddleware, controller.support.getMyTickets);
  router.get(SUPPORT_ROUTES.TICKETS_ADMIN, authMiddleware, requireRole([USER_ROLES.ADMIN]), controller.support.getAdminTickets);
  router.post(SUPPORT_ROUTES.TICKETS, authMiddleware, validate(createTicketSchema), controller.support.createTicket);
  router.patch(SUPPORT_ROUTES.TICKET_STATUS,authMiddleware,requireRole([USER_ROLES.ADMIN]),validate(updateTicketStatusSchema),controller.support.updateTicketStatus)

  return router;
}
