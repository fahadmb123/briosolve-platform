import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { requireSubscriptionFeature } from "../../../../shared/middlewares/subscription.middleware";
import { rateLimiter } from "../../../../shared/middlewares/rate-limiter";
import validate from "../../../../shared/middlewares/validate-request";
import { compareQuotationsSchema } from "../schemas/compare-quotations.schema";
import { chatWithAiSchema } from "../schemas/chat-with-ai.schema";
import { createAiChatSessionSchema } from "../schemas/create-chat-session.schema";
import { AiRouteDependencies } from "../types/ai.route.dependencies";
import { AI_ROUTES } from "../constants/ai.routes.constants";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function buildAiRoute(deps: AiRouteDependencies): Router {
    const router = Router();

    router.get(AI_ROUTES.TOP_PROVIDERS, deps.ai.getTopProviders);
    router.get(AI_ROUTES.TOP_DEMANDED_SERVICES, authMiddleware, requireRole([USER_ROLES.PROVIDER]), deps.ai.getTopDemandedServices);
    router.get(AI_ROUTES.CHAT_HISTORY, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), requireSubscriptionFeature(ROUTE_CONSTANTS.AI_ASSISTANT_ACCESS), deps.ai.getHistory);
    router.get(AI_ROUTES.CHAT_SESSIONS, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), requireSubscriptionFeature(ROUTE_CONSTANTS.AI_ASSISTANT_ACCESS), deps.ai.getSessions);
    router.post(AI_ROUTES.COMPARE_QUOTATIONS, authMiddleware, requireRole([USER_ROLES.CUSTOMER]), rateLimiter({ windowSeconds: 60, maxRequests: 15, prefix: ROUTE_CONSTANTS.AI_COMPARE }), validate(compareQuotationsSchema), deps.ai.compareQuotations);
    router.post(AI_ROUTES.CHAT, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), rateLimiter({ windowSeconds: 60, maxRequests: 20, prefix: ROUTE_CONSTANTS.AI_CHAT }), requireSubscriptionFeature(ROUTE_CONSTANTS.AI_ASSISTANT_ACCESS), validate(chatWithAiSchema), deps.ai.chat);
    router.post(AI_ROUTES.CHAT_SESSIONS, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), requireSubscriptionFeature(ROUTE_CONSTANTS.AI_ASSISTANT_ACCESS), validate(createAiChatSessionSchema), deps.ai.createSession);
    router.delete(AI_ROUTES.CHAT_SESSION_BY_ID, authMiddleware, requireRole([USER_ROLES.CUSTOMER, USER_ROLES.PROVIDER, USER_ROLES.ADMIN]), deps.ai.deleteSession);

    return router;
}
