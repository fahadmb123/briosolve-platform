import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const updatePlanFeatureSchema = z.object({
    id: z.string().optional(),
    code: z.string().min(1, VALIDATION_MESSAGES.SUBSCRIPTION.FEATURE_CODE_IS_REQUIRED),
    name: z.string().optional(),
    value: z.string().min(1, VALIDATION_MESSAGES.SUBSCRIPTION.FEATURE_VALUE_IS_REQUIRED),
    limitValue: z.number().nullable().optional()
});

export const updateSubscriptionPlanSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, VALIDATION_MESSAGES.SUBSCRIPTION.PLAN_NAME_MUST_BE_BETWEEN_3_AND_50_CHARACTERS)
        .max(50, VALIDATION_MESSAGES.SUBSCRIPTION.PLAN_NAME_MUST_BE_BETWEEN_3_AND_50_CHARACTERS),
    price: z
        .number()
        .min(0, VALIDATION_MESSAGES.SUBSCRIPTION.PRICE_CANNOT_BE_NEGATIVE)
        .max(500000, VALIDATION_MESSAGES.SUBSCRIPTION.PRICE_CANNOT_EXCEED_5_00_000),
    description: z
        .string()
        .trim()
        .min(10, VALIDATION_MESSAGES.SUBSCRIPTION.PLAN_SUMMARY_MUST_BE_BETWEEN_10_AND_250_CHARACTE)
        .max(250, VALIDATION_MESSAGES.SUBSCRIPTION.PLAN_SUMMARY_MUST_BE_BETWEEN_10_AND_250_CHARACTE),
    isActive: z.boolean().optional(),
    features: z.array(updatePlanFeatureSchema).optional().default([])
});

export type UpdateSubscriptionPlanInput = z.infer<typeof updateSubscriptionPlanSchema>;

export const extendSubscriptionSchema = z.object({
    days: z.number().int().min(1, VALIDATION_MESSAGES.SUBSCRIPTION.DAYS_MUST_BE_AT_LEAST_1).max(365, VALIDATION_MESSAGES.SUBSCRIPTION.DAYS_CANNOT_EXCEED_365).optional().default(30)
});

export type ExtendSubscriptionInput = z.infer<typeof extendSubscriptionSchema>;

export const subscribeFreeSchema = z.object({
    planId: z.string().uuid(VALIDATION_MESSAGES.SUBSCRIPTION.INVALID_PLAN_ID)
});

export type SubscribeFreeInput = z.infer<typeof subscribeFreeSchema>;

export const createSubscriptionOrderSchema = z.object({
    planId: z.string().uuid(VALIDATION_MESSAGES.SUBSCRIPTION.INVALID_PLAN_ID)
});

export type CreateSubscriptionOrderInput = z.infer<typeof createSubscriptionOrderSchema>;

export const verifySubscriptionPaymentSchema = z.object({
    planId: z.string().uuid(VALIDATION_MESSAGES.SUBSCRIPTION.INVALID_PLAN_ID),
    razorpayOrderId: z.string().min(1, VALIDATION_MESSAGES.SUBSCRIPTION.RAZORPAY_ORDER_ID_IS_REQUIRED),
    razorpayPaymentId: z.string().min(1, VALIDATION_MESSAGES.SUBSCRIPTION.RAZORPAY_PAYMENT_ID_IS_REQUIRED),
    razorpaySignature: z.string().min(1, VALIDATION_MESSAGES.SUBSCRIPTION.RAZORPAY_SIGNATURE_IS_REQUIRED)
});

export type VerifySubscriptionPaymentInput = z.infer<typeof verifySubscriptionPaymentSchema>;
