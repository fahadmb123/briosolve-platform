import { SubscriptionController } from "../../presentation/controllers/subscription.controller";
import {
    createGetSubscriptionPlansUseCase,
    createUpdateSubscriptionPlanUseCase,
    createGetSubscribersUseCase,
    createCancelSubscriptionUseCase,
    createExtendSubscriptionPeriodUseCase,
    createGetSubscriptionTransactionsUseCase,
    createGetMySubscriptionUseCase,
    createSubscribeFreeUseCase,
    createCreateSubscriptionOrderUseCase,
    createVerifySubscriptionPaymentUseCase,
    createGetUserInvoicesUseCase
} from "./useCases";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { CreateBulkNotificationRequestDto } from "../../../notification/application/dtos/request/create-bulk-notifications.dto";
import { NotificationResponseDto } from "../../../notification/application/dtos/response/notification-response.dto";

export function createSubscriptionController(
    bulkNotificationUseCase?: IUseCase<CreateBulkNotificationRequestDto, NotificationResponseDto[]>
): SubscriptionController {
    const getSubscriptionPlansUseCase = createGetSubscriptionPlansUseCase();
    const updateSubscriptionPlanUseCase = createUpdateSubscriptionPlanUseCase(bulkNotificationUseCase);
    const getSubscribersUseCase = createGetSubscribersUseCase();
    const cancelSubscriptionUseCase = createCancelSubscriptionUseCase();
    const extendSubscriptionPeriodUseCase = createExtendSubscriptionPeriodUseCase();
    const getSubscriptionTransactionsUseCase = createGetSubscriptionTransactionsUseCase();
    const getMySubscriptionUseCase = createGetMySubscriptionUseCase();
    const subscribeFreeUseCase = createSubscribeFreeUseCase();
    const createSubscriptionOrderUseCase = createCreateSubscriptionOrderUseCase();
    const verifySubscriptionPaymentUseCase = createVerifySubscriptionPaymentUseCase();
    const getUserInvoicesUseCase = createGetUserInvoicesUseCase();

    return new SubscriptionController(
        getSubscriptionPlansUseCase,
        updateSubscriptionPlanUseCase,
        getSubscribersUseCase,
        cancelSubscriptionUseCase,
        extendSubscriptionPeriodUseCase,
        getSubscriptionTransactionsUseCase,
        getMySubscriptionUseCase,
        subscribeFreeUseCase,
        createSubscriptionOrderUseCase,
        verifySubscriptionPaymentUseCase,
        getUserInvoicesUseCase
    );
}
