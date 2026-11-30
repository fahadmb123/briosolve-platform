import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { generateCallTokenSchema } from "../schemas/communication.schema";
import { CommunicationRouteDependencies } from "../types/communication.route.dependencies";
import { COMMUNICATION_ROUTES } from "../constants/communication.routes.constants";

export function buildCommunicationRoutes(controller: CommunicationRouteDependencies): Router {
    const router = Router();

    router.use(authMiddleware);

    router.post(
        COMMUNICATION_ROUTES.CALL_TOKEN,
        validate(generateCallTokenSchema),
        controller.communication.generateCallToken
    );

    return router;
}
