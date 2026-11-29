import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ISubscriptionPlanRepository } from "../../domain/repositories/ISubscriptionPlanRepository";
import { UpdateSubscriptionPlanUseCaseDto } from "../dtos/request/update-subscription-plan.dto";
import { SubscriptionPlanResponseDto } from "../dtos/response/subscription-plan-response.dto";
import { SubscriptionMapper } from "../mappers/subscription.mapper";

export class UpdateSubscriptionPlanUseCase implements IUseCase<UpdateSubscriptionPlanUseCaseDto, SubscriptionPlanResponseDto> {
    constructor(private readonly _planRepository: ISubscriptionPlanRepository) {}

    async execute({ id, input }: UpdateSubscriptionPlanUseCaseDto): Promise<SubscriptionPlanResponseDto> {
        if (!id) {
            throw new ApplicationError("BAD_REQUEST", "Plan ID is required", "VALIDATION");
        }

        const existing = await this._planRepository.findById(id);
        if (!existing) {
            throw new ApplicationError("NOT_FOUND", "Subscription plan not found", "NOT_FOUND");
        }

        const trimmedName = (input.name || "").trim();
        if (!trimmedName || trimmedName.length < 3 || trimmedName.length > 50) {
            throw new ApplicationError("BAD_REQUEST", "Plan name must be between 3 and 50 characters", "VALIDATION");
        }

        const trimmedDesc = (input.description || "").trim();
        if (!trimmedDesc || trimmedDesc.length < 10 || trimmedDesc.length > 250) {
            throw new ApplicationError("BAD_REQUEST", "Plan summary must be between 10 and 250 characters", "VALIDATION");
        }

        const isFree = existing.tier === "FREE";
        const price = isFree ? 0 : Number(input.price);
        if (!isFree && (isNaN(price) || price < 1 || price > 500000)) {
            throw new ApplicationError("BAD_REQUEST", "Valid price between ₹1 and ₹5,00,000 is required", "VALIDATION");
        }

        const isActive = isFree ? true : Boolean(input.isActive);

        await this._planRepository.updatePlan(id, {
            name: trimmedName,
            price,
            description: trimmedDesc,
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

        return SubscriptionMapper.toPlanResponseDto(updated);
    }
}
