import { PrismaSubscriptionPlanRepository } from "../repositories/prismaSubscriptionPlan.repository";
import { PrismaUserSubscriptionRepository } from "../repositories/prismaUserSubscription.repository";
import { PrismaAiUsageRepository } from "../repositories/prismaAiUsage.repository";
import { PrismaSubscriptionPaymentRepository } from "../repositories/prismaSubscriptionPayment.repository";

export const subscriptionPlanRepository = new PrismaSubscriptionPlanRepository();
export const userSubscriptionRepository = new PrismaUserSubscriptionRepository(subscriptionPlanRepository);
export const subscriptionPaymentRepository = new PrismaSubscriptionPaymentRepository(subscriptionPlanRepository);
export const aiUsageRepository = new PrismaAiUsageRepository();
