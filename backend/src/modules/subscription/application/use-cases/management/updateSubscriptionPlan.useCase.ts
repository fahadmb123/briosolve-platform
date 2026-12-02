import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { ISubscriptionPlanRepository } from "../../../domain/repositories/ISubscriptionPlanRepository";
import { IUserRepository } from "../../../../user-management/domain/repositories/IUserRepository";
import { UpdateSubscriptionPlanUseCaseDto } from "../../dtos/request/update-subscription-plan.dto";
import { SubscriptionPlanResponseDto } from "../../dtos/response/subscription-plan-response.dto";
import { SubscriptionMapper } from "../../mappers/subscription.mapper";
import { CreateBulkNotificationRequestDto } from "../../../../notification/application/dtos/request/create-bulk-notifications.dto";
import { NotificationResponseDto } from "../../../../notification/application/dtos/response/notification-response.dto";
import { logger } from "../../../../../shared/logger/logger";
import { invalidateSubscriptionPlansCache } from "../../../infrastructure/cache/subscriptionPlanCache";

export class UpdateSubscriptionPlanUseCase implements IUseCase<UpdateSubscriptionPlanUseCaseDto, SubscriptionPlanResponseDto> {
    constructor(
        private readonly _planRepository: ISubscriptionPlanRepository,
        private readonly _userRepository: IUserRepository,
        private readonly _createBulkNotificationUseCase?: IUseCase<CreateBulkNotificationRequestDto, NotificationResponseDto[]>
    ) {}

    async execute({ id, input }: UpdateSubscriptionPlanUseCaseDto): Promise<SubscriptionPlanResponseDto> {
        const existing = await this._planRepository.findById(id);
        if (!existing) {
            throw new ApplicationError("NOT_FOUND", "Subscription plan not found", "NOT_FOUND");
        }

        const isFree = existing.tier === "FREE";
        const price = isFree ? 0 : input.price;
        const isActive = isFree ? true : Boolean(input.isActive);

        await this._planRepository.updatePlan(id, {
            name: input.name,
            price,
            description: input.description,
            isActive
        });

        if (Array.isArray(input.features)) {
            for (const f of input.features) {
                if (f.code) {
                    await this._planRepository.updatePlanFeature(
                        id,
                        f.code,
                        f.value,
                        f.limitValue
                    );
                }
            }
        }

        const updated = await this._planRepository.findById(id);
        if (!updated) {
            throw new ApplicationError("INTERNAL_ERROR", "Failed to retrieve updated plan", "INTERNAL");
        }

        await invalidateSubscriptionPlansCache();

        if (this._createBulkNotificationUseCase) {
            try {
                const activeUsers = await this._userRepository.getAllActiveUsers();
                const recipientIds = activeUsers.map((u) => u.id);

                if (recipientIds.length > 0) {
                    await this._createBulkNotificationUseCase.execute({
                        recipientIds,
                        title: "Subscription Plan Updated",
                        title_code: "SUBSCRIPTION_PLAN_UPDATED",
                        message: `The ${updated.name} plan entitlements and terms have been updated.`,
                        type: "INFO"
                    });
                }
            } catch (notifyErr) {
                logger.error({ err: notifyErr, planId: id }, "Failed to dispatch subscription plan update notifications");
            }
        }

        return SubscriptionMapper.toPlanResponseDto(updated);
    }
}
