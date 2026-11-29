import { PrismaSubscriptionPlanRepository } from "../repositories/prismaSubscriptionPlan.repository";
import { PrismaUserSubscriptionRepository } from "../repositories/prismaUserSubscription.repository";
import { PrismaAiUsageRepository } from "../repositories/prismaAiUsage.repository";

export const subscriptionPlanRepository = new PrismaSubscriptionPlanRepository();
export const userSubscriptionRepository = new PrismaUserSubscriptionRepository(subscriptionPlanRepository);
export const aiUsageRepository = new PrismaAiUsageRepository();
