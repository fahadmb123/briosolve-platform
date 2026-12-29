import webpush from "web-push";
import type { INotificationDelivery } from "../../application/interfaces/INotificationDelivery";
import type { NotificationResponseDto } from "../../application/dtos/response/notification-response.dto";
import type { IPushSubscriptionRepository } from "../../domain/repositories/IPushSubscription.respository";
import { logger } from "../../../../shared/logger/logger";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class WebPushNotificationDeliveryAdapter implements INotificationDelivery {
    private _vapidConfigured = false;

    constructor(
        private readonly _pushSubscriptionRepository: IPushSubscriptionRepository,
    ) {
        this.initVapid();
    }

    private initVapid(): void {
        const subject = process.env.VAPID_SUBJECT?.replace(/^["']|["']$/g, INFRASTRUCTURE_CONSTANTS.NOTIFICATION.EMPTY);
        const publicKey = process.env.VAPID_PUBLIC_KEY?.replace(/^["']|["']$/g, INFRASTRUCTURE_CONSTANTS.NOTIFICATION.EMPTY);
        const privateKey = process.env.VAPID_PRIVATE_KEY?.replace(/^["']|["']$/g, INFRASTRUCTURE_CONSTANTS.NOTIFICATION.EMPTY);

        if (subject && publicKey && privateKey) {
            webpush.setVapidDetails(subject, publicKey, privateKey);
            this._vapidConfigured = true;
        }
    }

    async deliver(notification: NotificationResponseDto): Promise<void> {
        await this.send(notification).catch((error) => {
            logger.error({ error }, INFRASTRUCTURE_CONSTANTS.NOTIFICATION.WEB_PUSH_DELIVERY_ERROR);
        });
    }

    private async send(notification: NotificationResponseDto): Promise<void> {
        if (!this._vapidConfigured) {
            this.initVapid();
        }

        if (!this._vapidConfigured) {
            logger.warn(INFRASTRUCTURE_CONSTANTS.NOTIFICATION.WEB_PUSH_VAPID_DETAILS_NOT_CONFIGURED_SKIPPING_D);
            return;
        }

        const subscriptions = await this._pushSubscriptionRepository.findByUserId(
            notification.recipient_id,
        )

        if (!subscriptions || subscriptions.length === 0) return

        const payload = JSON.stringify({
            title: notification.title,
            body: notification.message,
            data: {
                id: notification.id,
                recipient_id: notification.recipient_id,
                type: notification.type,
                created_at: notification.created_at,
            },
        });

        await Promise.allSettled(
            subscriptions.map(async (sub) => {
                try {
                    await webpush.sendNotification(
                        {
                            endpoint: sub.endpoint,
                            keys: {
                                p256dh: sub.p256dh,
                                auth: sub.auth,
                            },
                        },
                        payload,
                    );
                } catch (error: unknown) {
                    const statusCode = (error as { statusCode?: number })?.statusCode;
                    if (statusCode === 404 || statusCode === 410) {
                        await this._pushSubscriptionRepository.deleteByEndpoint(sub.endpoint);
                    } else {
                        logger.error({ error, endpoint: sub.endpoint }, INFRASTRUCTURE_CONSTANTS.NOTIFICATION.WEB_PUSH_SEND_FAILED);
                    }
                }
            }),
        );
    }
}
