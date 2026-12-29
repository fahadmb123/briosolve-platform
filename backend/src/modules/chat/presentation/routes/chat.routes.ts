import { Router } from "express";
import { ChatController } from "../controllers/chat.controller";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { rateLimiter } from "../../../../shared/middlewares/rate-limiter";
import validate from "../../../../shared/middlewares/validate-request";
import { upload } from "../../../../shared/utils/multer";
import { startConversationSchema, sendMessageSchema } from "../validators/chat.validator";
import { CHAT_ROUTES } from "../constants/chat.routes.constants";
import { ROUTE_CONSTANTS } from "../../../../shared/constants/route-constants";

export function createChatRouter(chatController: ChatController): Router {
    const router = Router();

    router.use(authMiddleware);

    router.get(CHAT_ROUTES.CONVERSATIONS, chatController.getConversations);
    router.get(CHAT_ROUTES.MESSAGES, chatController.getMessages);
    router.post(CHAT_ROUTES.UPLOAD, rateLimiter({ windowSeconds: 60, maxRequests: 15, prefix: ROUTE_CONSTANTS.CHAT_UPLOAD }), upload.single(ROUTE_CONSTANTS.IMAGE), chatController.uploadAttachment);
    router.post(CHAT_ROUTES.CONVERSATIONS, validate(startConversationSchema), chatController.startConversation);
    router.post(CHAT_ROUTES.MESSAGES, validate(sendMessageSchema), chatController.sendMessage);
    router.patch(CHAT_ROUTES.READ, chatController.markAsRead);

    return router;
}
