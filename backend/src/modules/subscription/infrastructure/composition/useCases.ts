import { subscriptionPlanRepository, userSubscriptionRepository, subscriptionPaymentRepository } from "./repositories";
import { userRepository } from "../../../user-management/infrastructure/composition/repositories";
import { GetSubscriptionPlansUseCase } from "../../application/use-cases/getSubscriptionPlans.useCase";
import { UpdateSubscriptionPlanUseCase } from "../../application/use-cases/updateSubscriptionPlan.useCase";
import { GetSubscribersUseCase } from "../../application/use-cases/getSubscribers.useCase";
import { CancelSubscriptionUseCase } from "../../application/use-cases/cancelSubscription.useCase";
import { ExtendSubscriptionPeriodUseCase } from "../../application/use-cases/extendSubscriptionPeriod.useCase";
import { GetSubscriptionTransactionsUseCase } from "../../application/use-cases/getSubscriptionTransactions.useCase";
import { GetMySubscriptionUseCase } from "../../application/use-cases/getMySubscription.useCase";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreateBulkNotificationRequestDto } from "../../../notification/application/dtos/request/create-bulk-notifications.dto";
import { NotificationResponseDto } from "../../../notification/application/dtos/response/notification-response.dto";

export function createGetSubscriptionPlansUseCase(): GetSubscriptionPlansUseCase {
    return new GetSubscriptionPlansUseCase(subscriptionPlanRepository);
}

export function createUpdateSubscriptionPlanUseCase(
    bulkNotificationUseCase?: IUseCase<CreateBulkNotificationRequestDto, NotificationResponseDto[]>
): UpdateSubscriptionPlanUseCase {
    return new UpdateSubscriptionPlanUseCase(subscriptionPlanRepository, userRepository, bulkNotificationUseCase);
}

export function createGetSubscribersUseCase(): GetSubscribersUseCase {
    return new GetSubscribersUseCase(userSubscriptionRepository);
}

export function createCancelSubscriptionUseCase(): CancelSubscriptionUseCase {
    return new CancelSubscriptionUseCase(userSubscriptionRepository);
}

export function createExtendSubscriptionPeriodUseCase(): ExtendSubscriptionPeriodUseCase {
    return new ExtendSubscriptionPeriodUseCase(userSubscriptionRepository);
}

export function createGetSubscriptionTransactionsUseCase(): GetSubscriptionTransactionsUseCase {
    return new GetSubscriptionTransactionsUseCase(subscriptionPaymentRepository);
}

export function createGetMySubscriptionUseCase(): GetMySubscriptionUseCase {
    return new GetMySubscriptionUseCase(userSubscriptionRepository, subscriptionPlanRepository);
}
