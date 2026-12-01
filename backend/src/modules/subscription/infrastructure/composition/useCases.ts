import { subscriptionPlanRepository, userSubscriptionRepository, subscriptionPaymentRepository, aiUsageRepository } from "./repositories";
import { userRepository } from "../../../user-management/infrastructure/composition/repositories";
import { razorpayService } from "../../../payment/infrastructure/composition/services";
import { GetSubscriptionPlansUseCase } from "../../application/use-cases/plans/getSubscriptionPlans.useCase";
import { UpdateSubscriptionPlanUseCase } from "../../application/use-cases/management/updateSubscriptionPlan.useCase";
import { GetSubscribersUseCase } from "../../application/use-cases/management/getSubscribers.useCase";
import { CancelSubscriptionUseCase } from "../../application/use-cases/plans/cancelSubscription.useCase";
import { ExtendSubscriptionPeriodUseCase } from "../../application/use-cases/management/extendSubscriptionPeriod.useCase";
import { GetSubscriptionTransactionsUseCase } from "../../application/use-cases/management/getSubscriptionTransactions.useCase";
import { GetMySubscriptionUseCase } from "../../application/use-cases/plans/getMySubscription.useCase";
import { SubscribeFreeUseCase } from "../../application/use-cases/billing/subscribeFree.useCase";
import { CreateSubscriptionOrderUseCase } from "../../application/use-cases/billing/createSubscriptionOrder.useCase";
import { VerifySubscriptionPaymentUseCase } from "../../application/use-cases/billing/verifySubscriptionPayment.useCase";
import { GetUserInvoicesUseCase } from "../../application/use-cases/billing/getUserInvoices.useCase";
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
    return new GetMySubscriptionUseCase(userSubscriptionRepository, subscriptionPlanRepository, aiUsageRepository);
}

export function createSubscribeFreeUseCase(): SubscribeFreeUseCase {
    return new SubscribeFreeUseCase(userSubscriptionRepository, subscriptionPlanRepository);
}

export function createCreateSubscriptionOrderUseCase(): CreateSubscriptionOrderUseCase {
    return new CreateSubscriptionOrderUseCase(subscriptionPlanRepository, razorpayService);
}

export function createVerifySubscriptionPaymentUseCase(): VerifySubscriptionPaymentUseCase {
    return new VerifySubscriptionPaymentUseCase(
        userSubscriptionRepository,
        subscriptionPlanRepository,
        subscriptionPaymentRepository,
        razorpayService
    );
}

export function createGetUserInvoicesUseCase(): GetUserInvoicesUseCase {
    return new GetUserInvoicesUseCase(subscriptionPaymentRepository);
}
