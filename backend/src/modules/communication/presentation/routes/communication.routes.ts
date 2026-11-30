import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { generateCallTokenSchema } from "../schemas/communication.schema";
import { CommunicationRouteDependencies } from "../types/communication.route.dependencies";

export function buildCommunicationRoutes(controller: CommunicationRouteDependencies): Router {
    const router = Router();

    router.use(authMiddleware);

    // The subscription feature-gate is enforced on the INITIATING side only
    // (via the frontend's hasFeature check before emitting call:initiate).
    // The token endpoint must be open to ALL authenticated users so that
    // a free user can receive (accept) a call placed by a subscribed user.
    router.post(
        "/call/token",
        validate(generateCallTokenSchema),
        controller.communication.generateCallToken
    );

    return router;
}
