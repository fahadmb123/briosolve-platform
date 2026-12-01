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

export function buildAiRoute(deps: AiRouteDependencies): Router {
    const router = Router();

    router.get(AI_ROUTES.TOP_PROVIDERS, deps.ai.getTopProviders);
    router.get(AI_ROUTES.TOP_DEMANDED_SERVICES, authMiddleware, requireRole(["PROVIDER"]), deps.ai.getTopDemandedServices);
    router.get(AI_ROUTES.CHAT_HISTORY, authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), requireSubscriptionFeature("ai_assistant_access"), deps.ai.getHistory);
    router.get(AI_ROUTES.CHAT_SESSIONS, authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), requireSubscriptionFeature("ai_assistant_access"), deps.ai.getSessions);
    router.post(AI_ROUTES.COMPARE_QUOTATIONS, authMiddleware, requireRole(["CUSTOMER"]), rateLimiter({ windowSeconds: 60, maxRequests: 15, prefix: "ai_compare" }), validate(compareQuotationsSchema), deps.ai.compareQuotations);
    router.post(AI_ROUTES.CHAT, authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), rateLimiter({ windowSeconds: 60, maxRequests: 20, prefix: "ai_chat" }), requireSubscriptionFeature("ai_assistant_access"), validate(chatWithAiSchema), deps.ai.chat);
    router.post(AI_ROUTES.CHAT_SESSIONS, authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), requireSubscriptionFeature("ai_assistant_access"), validate(createAiChatSessionSchema), deps.ai.createSession);
    router.delete(AI_ROUTES.CHAT_SESSION_BY_ID, authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), deps.ai.deleteSession);

    return router;
}
