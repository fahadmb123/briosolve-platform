import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireSubscriptionFeature } from "../../../../shared/middlewares/subscription.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { generateCallTokenSchema } from "../schemas/communication.schema";
import { CommunicationRouteDependencies } from "../types/communication.route.dependencies";

export function buildCommunicationRoutes(controller: CommunicationRouteDependencies): Router {
    const router = Router();

    router.use(authMiddleware);
    
    router.post(
        "/call/token",
        validate(generateCallTokenSchema),
        requireSubscriptionFeature("voice_video_calling", "CUSTOMER"),
        controller.communication.generateCallToken
    );

    return router;
}
