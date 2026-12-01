import { GetNotificationsUseCase } from "../../application/use-cases/in-app/getNotifications.useCase";
import { GetUnreadCountUseCase } from "../../application/use-cases/in-app/getUnreadCount.useCase";
import { MarkAllAsReadUseCase } from "../../application/use-cases/in-app/markAllAsRead.useCase";
import { UpdateNotificationUseCase } from "../../application/use-cases/in-app/updateNotification.useCase";
import { notificastionRepository, pushSubscriptionRepository, userRepository } from "./repositories";
import type { Server } from "socket.io";
import { CreateNotificationUseCase } from "../../application/use-cases/in-app/createNotification.usecase";
import { SocketIoNotificationDeliveryAdapter } from "../adapters/socket-io-notification-delivery.adapter";
import { WebPushNotificationDeliveryAdapter } from "../adapters/web-push-notification-delivery.adapter";
import { CompositeNotificationDeliveryAdapter } from "../adapters/composite-notification-delivery.adapter";
import { SavePushSubscriptionUseCase } from "../../application/use-cases/push/savePushSubscription.useCase";
import { DeletePushSubscriptionUseCase } from "../../application/use-cases/push/deletePushSubscription.useCase";
import { CreateBulkNotificationsUseCase } from "../../application/use-cases/in-app/createBulkNotifications.useCase";

export const getNotificationsUseCase = new GetNotificationsUseCase(
    notificastionRepository,
    userRepository,
);

export const updateNotificationUseCase = new UpdateNotificationUseCase(
    notificastionRepository,
    userRepository,
);

export const markAllAsReadUseCase = new MarkAllAsReadUseCase(
    notificastionRepository,
    userRepository,
);

export const getUnreadCountUseCase = new GetUnreadCountUseCase(
    notificastionRepository,
    userRepository,
);

export const savePushSubscriptionUseCase = new SavePushSubscriptionUseCase(
    pushSubscriptionRepository,
    userRepository,
);

export const deletePushSubscriptionUseCase = new DeletePushSubscriptionUseCase(
    pushSubscriptionRepository,
);

export const webPushDelivery = new WebPushNotificationDeliveryAdapter(pushSubscriptionRepository);

export function createNotificationUseCase(
    io: Server,
): CreateNotificationUseCase {
    const socketIoDelivery = new SocketIoNotificationDeliveryAdapter(io);
    const notificationDelivery = new CompositeNotificationDeliveryAdapter([
        socketIoDelivery,
        webPushDelivery,
    ]);

    return new CreateNotificationUseCase(
        notificastionRepository,
        notificationDelivery,
    );
}


export function createBulkNotificationUseCase(
    io: Server,
): CreateBulkNotificationsUseCase {
    const socketIoDelivery = new SocketIoNotificationDeliveryAdapter(io);
    const notificationDelivery = new CompositeNotificationDeliveryAdapter([
        socketIoDelivery,
        webPushDelivery,
    ]);

    return new CreateBulkNotificationsUseCase(
        notificastionRepository,
        notificationDelivery,
    );
}