import type { Server } from "socket.io";
import type { INotificationDelivery } from "../../application/interfaces/INotificationDelivery";
import type { NotificationResponseDto } from "../../application/dtos/response/notification-response.dto";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class SocketIoNotificationDeliveryAdapter implements INotificationDelivery {

    constructor(
        private readonly _io: Server,
    ) {}

    async deliver(notification: NotificationResponseDto): Promise<void> {
        await this._io
            .to(`user:${notification.recipient_id}`)
            .emit(INFRASTRUCTURE_CONSTANTS.NOTIFICATION.NOTIFICATION_NEW, notification);
    }
}
