import { Router } from "express";
import type { NotificationController } from "../../presentation/controller/notification.controller";
import {
    createNotificationSchema,
    updateNotificationSchema,
    savePushSubscriptionSchema,
    deletePushSubscriptionSchema,
} from "../validators/notification.validator";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import validate from "../../../../shared/middlewares/validate-request";
import { NOTIFICATION_ROUTES } from "../constants/notification.routes.constants";

export function createNotificationRouter(notificationController: NotificationController) {
    const router = Router();

    router.get(NOTIFICATION_ROUTES.UNREAD_COUNT, authMiddleware, notificationController.getUnreadCount);
    
    router.get(NOTIFICATION_ROUTES.ROOT, authMiddleware, notificationController.getNotifications);
    router.post(NOTIFICATION_ROUTES.ROOT, authMiddleware, validate(createNotificationSchema), notificationController.create);
    router.patch(NOTIFICATION_ROUTES.ROOT, authMiddleware, validate(updateNotificationSchema), notificationController.markAllAsRead);
    router.patch(NOTIFICATION_ROUTES.BY_ID, authMiddleware, validate(updateNotificationSchema), notificationController.update);
    
    router.post(NOTIFICATION_ROUTES.PUSH_SUBSCRIBE, authMiddleware, validate(savePushSubscriptionSchema), notificationController.subscribePush);
    router.post(NOTIFICATION_ROUTES.PUSH_UNSUBSCRIBE, authMiddleware, validate(deletePushSubscriptionSchema), notificationController.unsubscribePush);

    return router;
}
