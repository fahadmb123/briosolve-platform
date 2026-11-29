import type { Request, Response, NextFunction } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetSubscriptionPlansDto } from "../../application/dtos/request/get-subscription-plans.dto";
import { UpdateSubscriptionPlanUseCaseDto } from "../../application/dtos/request/update-subscription-plan.dto";
import { SubscriptionPlanResponseDto } from "../../application/dtos/response/subscription-plan-response.dto";
import { PlanTargetRole } from "../../domain/entities/subscription-plan.entity";

export class SubscriptionController extends BaseController {
    constructor(
        private readonly _getPlansUseCase: IUseCase<GetSubscriptionPlansDto, SubscriptionPlanResponseDto[]>,
        private readonly _updatePlanUseCase: IUseCase<UpdateSubscriptionPlanUseCaseDto, SubscriptionPlanResponseDto>
    ) {
        super();
    }

    getPlans = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const targetRole = req.query.targetRole as PlanTargetRole | undefined;
            const activeOnly = req.query.activeOnly === "true";

            const plans = await this._getPlansUseCase.execute({
                targetRole,
                activeOnly
            });

            return this.sendSuccess(res, "Subscription plans retrieved successfully", plans);
        } catch (error) {
            next(error);
        }
    };

    updatePlan = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const planId = req.params.id;
            const { name, price, description, isActive, features } = req.body;

            const updated = await this._updatePlanUseCase.execute({
                id: planId as string,
                input: {
                    name,
                    price,
                    description,
                    isActive,
                    features
                }
            });

            return this.sendSuccess(res, "Subscription plan updated successfully", updated);
        } catch (error) {
            next(error);
        }
    };
}
