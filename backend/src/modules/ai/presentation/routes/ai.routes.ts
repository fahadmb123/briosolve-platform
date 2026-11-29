import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { requireSubscriptionFeature } from "../../../../shared/middlewares/subscription.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { compareQuotationsSchema } from "../schemas/compare-quotations.schema";
import { chatWithAiSchema } from "../schemas/chat-with-ai.schema";
import { createAiChatSessionSchema } from "../schemas/create-chat-session.schema";
import { AiRouteDependencies } from "../types/ai.route.dependencies";

export function buildAiRoute(deps: AiRouteDependencies): Router {
    const router = Router();

    router.get("/top-providers", deps.ai.getTopProviders);
    router.get("/top-demanded-services", authMiddleware, requireRole(["PROVIDER"]), deps.ai.getTopDemandedServices);
    router.post("/quotations/compare", authMiddleware, requireRole(["CUSTOMER"]), validate(compareQuotationsSchema), deps.ai.compareQuotations);
    router.post("/chat", authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), requireSubscriptionFeature("ai_assistant_access"), validate(chatWithAiSchema), deps.ai.chat);
    router.get("/chat/history", authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), requireSubscriptionFeature("ai_assistant_access"), deps.ai.getHistory);
    router.get("/chat/sessions", authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), requireSubscriptionFeature("ai_assistant_access"), deps.ai.getSessions);
    router.post("/chat/sessions", authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), requireSubscriptionFeature("ai_assistant_access"), validate(createAiChatSessionSchema), deps.ai.createSession);
    router.delete("/chat/sessions/:id", authMiddleware, requireRole(["CUSTOMER", "PROVIDER", "ADMIN"]), deps.ai.deleteSession);

    return router;
}
