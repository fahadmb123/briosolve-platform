import { Router } from "express";
import { ChatController } from "../controllers/chat.controller";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { upload } from "../../../../shared/utils/multer";
import { startConversationSchema, sendMessageSchema } from "../validators/chat.validator";
import { CHAT_ROUTES } from "../constants/chat.routes.constants";

export function createChatRouter(chatController: ChatController): Router {
    const router = Router();

    router.use(authMiddleware);

    router.get(CHAT_ROUTES.CONVERSATIONS, chatController.getConversations);
    router.get(CHAT_ROUTES.MESSAGES, chatController.getMessages);
    router.post(CHAT_ROUTES.UPLOAD, upload.single("image"), chatController.uploadAttachment);
    router.post(CHAT_ROUTES.CONVERSATIONS, validate(startConversationSchema), chatController.startConversation);
    router.post(CHAT_ROUTES.MESSAGES, validate(sendMessageSchema), chatController.sendMessage);
    router.patch(CHAT_ROUTES.READ, chatController.markAsRead);

    return router;
}
