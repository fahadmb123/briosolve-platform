import { buildSubscriptionRoute } from "../../presentation/routes/subscription.routes";
import { createSubscriptionController } from "./controller";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreateBulkNotificationRequestDto } from "../../../notification/application/dtos/request/create-bulk-notifications.dto";
import { NotificationResponseDto } from "../../../notification/application/dtos/response/notification-response.dto";

export function createSubscriptionRoutes(
    bulkNotificationUseCase?: IUseCase<CreateBulkNotificationRequestDto, NotificationResponseDto[]>
) {
    const subscriptionController = createSubscriptionController(bulkNotificationUseCase);
    return buildSubscriptionRoute({
        subscription: subscriptionController
    });
}

export * from "./repositories";
export * from "./useCases";
export * from "./controller";
