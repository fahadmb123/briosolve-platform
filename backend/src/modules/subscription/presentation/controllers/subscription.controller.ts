import type { Request, Response, NextFunction } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetSubscriptionPlansDto } from "../../application/dtos/request/get-subscription-plans.dto";
import { UpdateSubscriptionPlanUseCaseDto } from "../../application/dtos/request/update-subscription-plan.dto";
import { SubscriptionPlanResponseDto } from "../../application/dtos/response/subscription-plan-response.dto";
import { GetSubscribersDto } from "../../application/dtos/request/get-subscribers.dto";
import { ExtendSubscriptionDto } from "../../application/dtos/request/extend-subscription.dto";
import { GetSubscriptionTransactionsDto } from "../../application/dtos/request/get-subscription-transactions.dto";
import { SubscriberResponseDto } from "../../application/dtos/response/subscriber-response.dto";
import { SubscriptionTransactionResponseDto } from "../../application/dtos/response/subscription-transaction-response.dto";
import { MySubscriptionResponseDto } from "../../application/dtos/response/my-subscription-response.dto";
import { GetMySubscriptionInputDto } from "../../application/use-cases/plans/getMySubscription.useCase";
import { SubscribeFreeUseCaseDto } from "../../application/dtos/request/subscribe-free.dto";
import { CreateSubscriptionOrderUseCaseDto } from "../../application/dtos/request/create-subscription-order.dto";
import { SubscriptionOrderResponseDto } from "../../application/dtos/response/subscription-order-response.dto";
import { VerifySubscriptionPaymentUseCaseDto } from "../../application/dtos/request/verify-subscription-payment.dto";
import { PlanTargetRole } from "../../domain/entities/subscription-plan.entity";

export class SubscriptionController extends BaseController {
    constructor(
        private readonly _getPlansUseCase: IUseCase<GetSubscriptionPlansDto, SubscriptionPlanResponseDto[]>,
        private readonly _updatePlanUseCase: IUseCase<UpdateSubscriptionPlanUseCaseDto, SubscriptionPlanResponseDto>,
        private readonly _getSubscribersUseCase: IUseCase<GetSubscribersDto, SubscriberResponseDto[]>,
        private readonly _cancelSubscriptionUseCase: IUseCase<{ subscriptionId: string }, SubscriberResponseDto | null>,
        private readonly _extendSubscriptionPeriodUseCase: IUseCase<ExtendSubscriptionDto, SubscriberResponseDto | null>,
        private readonly _getTransactionsUseCase: IUseCase<GetSubscriptionTransactionsDto, SubscriptionTransactionResponseDto[]>,
        private readonly _getMySubscriptionUseCase: IUseCase<GetMySubscriptionInputDto, MySubscriptionResponseDto>,
        private readonly _subscribeFreeUseCase: IUseCase<SubscribeFreeUseCaseDto, MySubscriptionResponseDto>,
        private readonly _createOrderUseCase: IUseCase<CreateSubscriptionOrderUseCaseDto, SubscriptionOrderResponseDto>,
        private readonly _verifyPaymentUseCase: IUseCase<VerifySubscriptionPaymentUseCaseDto, MySubscriptionResponseDto>,
        private readonly _getUserInvoicesUseCase: IUseCase<{ userId: string }, SubscriptionTransactionResponseDto[]>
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

    getSubscribers = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const search = req.query.search as string | undefined;
            const role = req.query.role as string | undefined;
            const tier = req.query.tier as string | undefined;
            const status = req.query.status as string | undefined;

            const subscribers = await this._getSubscribersUseCase.execute({
                search,
                role,
                tier,
                status
            });

            return this.sendSuccess(res, "Subscribers retrieved successfully", subscribers);
        } catch (error) {
            next(error);
        }
    };

    cancelSubscription = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const subscriptionId = req.params.id as string;
            const canceled = await this._cancelSubscriptionUseCase.execute({ subscriptionId });

            return this.sendSuccess(res, "Subscription canceled successfully", canceled);
        } catch (error) {
            next(error);
        }
    };

    extendSubscription = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const subscriptionId = req.params.id as string;
            const days = Number(req.body.days) || 30;

            const extended = await this._extendSubscriptionPeriodUseCase.execute({
                subscriptionId,
                days
            });

            return this.sendSuccess(res, "Subscription period extended successfully", extended);
        } catch (error) {
            next(error);
        }
    };

    getTransactions = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const search = req.query.search as string | undefined;
            const status = req.query.status as string | undefined;

            const transactions = await this._getTransactionsUseCase.execute({
                search,
                status
            });

            return this.sendSuccess(res, "Subscription transactions retrieved successfully", transactions);
        } catch (error) {
            next(error);
        }
    };

    getMySubscription = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = req.user!;
            const mySubscription = await this._getMySubscriptionUseCase.execute({
                userId: user.userId,
                userRole: user.role
            });

            return this.sendSuccess(res, "My subscription details retrieved successfully", mySubscription);
        } catch (error) {
            next(error);
        }
    };

    subscribeFree = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = req.user!;
            const { planId } = req.body;

            const result = await this._subscribeFreeUseCase.execute({
                userId: user.userId,
                userRole: user.role,
                planId
            });

            return this.sendSuccess(res, "Subscribed to free plan successfully", result);
        } catch (error) {
            next(error);
        }
    };

    createOrder = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = req.user!;
            const { planId } = req.body;

            const order = await this._createOrderUseCase.execute({
                userId: user.userId,
                userRole: user.role,
                planId
            });

            return this.sendSuccess(res, "Subscription order generated successfully", order);
        } catch (error) {
            next(error);
        }
    };

    verifyPayment = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = req.user!;
            const { planId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

            const result = await this._verifyPaymentUseCase.execute({
                userId: user.userId,
                userRole: user.role,
                planId,
                razorpayOrderId,
                razorpayPaymentId,
                razorpaySignature
            });

            return this.sendSuccess(res, "Subscription payment verified and activated successfully", result);
        } catch (error) {
            next(error);
        }
    };

    getInvoices = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = req.user!;
            const invoices = await this._getUserInvoicesUseCase.execute({ userId: user.userId });

            return this.sendSuccess(res, "User subscription invoices retrieved successfully", invoices);
        } catch (error) {
            next(error);
        }
    };
}
