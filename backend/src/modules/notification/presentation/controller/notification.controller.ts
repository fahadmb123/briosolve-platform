import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { Request, Response } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreateNotificationRequestDto } from "../../application/dtos/request/create-notificastion.dto";
import { NotificationResponseDto } from "../../application/dtos/response/notification-response.dto";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { GetNotificationRequestDto, PaginatedNotificationsResponseDto } from "../../application/dtos/request/get-notifications.dto";
import { UpdateNotificationRequestDto } from "../../application/dtos/request/update-notificsation.dto";
import { SavePushSubscriptionRequestDto } from "../../application/dtos/request/save-push-subscription.dto";
import { DeletePushSubscriptionRequestDto } from "../../application/dtos/request/delete-push-subscription.dto";
import { STRING_LITERALS } from "../../../../shared/constants/http";

export class NotificationController extends BaseController {
    constructor(
        private readonly _createNotificationUseCase: IUseCase<CreateNotificationRequestDto, NotificationResponseDto>,
        private readonly _getNotificationsUseCase: IUseCase<GetNotificationRequestDto, PaginatedNotificationsResponseDto | NotificationResponseDto[]>,
        private readonly _updateNotificationUseCase: IUseCase<UpdateNotificationRequestDto, NotificationResponseDto>,
        private readonly _markAllAsRead: IUseCase<string, NotificationResponseDto[]>,
        private readonly _getUnreadCountUseCase: IUseCase<string, number>,
        private readonly _savePushSubscriptionUseCase?: IUseCase<SavePushSubscriptionRequestDto, void>,
        private readonly _deletePushSubscriptionUseCase?: IUseCase<DeletePushSubscriptionRequestDto, void>,
    ) {
        super();
    }

    create = async (req: Request, res: Response): Promise<void> => {
        const notification = await this._createNotificationUseCase.execute(req.body);

        this.sendSuccess(
            res,
            RESPONSE_MESSAGES.NOTIFICATION.NOTIFICATION_CREATED,
            notification
        );
    };

    getNotifications = async (req: Request, res: Response): Promise<void> => {
        const page = req.query.page !== undefined ? Number(req.query.page) : undefined;
        const limit = req.query.limit !== undefined ? Number(req.query.limit) : undefined;
        const unreadOnly = req.query.unreadOnly !== undefined ? req.query.unreadOnly === STRING_LITERALS.TRUE : undefined;

        const notifications = await this._getNotificationsUseCase.execute({
            recipientId: req.user?.userId as string,
            page: page && !isNaN(page) ? page : undefined,
            limit: limit && !isNaN(limit) ? limit : undefined,
            unreadOnly
        });

        this.sendSuccess(
            res,
            RESPONSE_MESSAGES.NOTIFICATION.FETCHED,
            notifications
        );
    };

    update = async (req: Request, res: Response): Promise<void> => {
        const id = req.params.id;

        await this._updateNotificationUseCase.execute({
            recipientId: req.user?.userId as string,
            id: id as string,
            input: req.body,
        });

        this.sendSuccess(
            res,
            RESPONSE_MESSAGES.NOTIFICATION.UPDATED
        );
    };

    markAllAsRead = async (req: Request, res: Response): Promise<void> => {
        await this._markAllAsRead.execute(req.user?.userId as string);

        this.sendSuccess(
            res,
            RESPONSE_MESSAGES.NOTIFICATION.UPDATED
        );
    };

    getUnreadCount = async (req: Request, res: Response): Promise<void> => {
        const count = await this._getUnreadCountUseCase.execute(req.user?.userId as string);

        this.sendSuccess(
            res,
            RESPONSE_MESSAGES.NOTIFICATION.COUNTED,
            count
        );
    };

    subscribePush = async (req: Request, res: Response): Promise<void> => {
        if (this._savePushSubscriptionUseCase) {
            await this._savePushSubscriptionUseCase.execute({
                userId: req.user?.userId as string,
                endpoint: req.body.endpoint,
                p256dh: req.body.p256dh,
                auth: req.body.auth,
            });
        }

        this.sendSuccess(
            res,
            RESPONSE_MESSAGES.NOTIFICATION.PUSH_SUBSCRIPTION_SAVED
        );
    };

    unsubscribePush = async (req: Request, res: Response): Promise<void> => {
        if (this._deletePushSubscriptionUseCase) {
            await this._deletePushSubscriptionUseCase.execute({
                endpoint: req.body.endpoint,
            });
        }

        this.sendSuccess(
            res,
            RESPONSE_MESSAGES.NOTIFICATION.PUSH_SUBSCRIPTION_REMOVED
        );
    };
}
