import { z } from "zod";

export const updatePlanFeatureSchema = z.object({
    id: z.string().optional(),
    code: z.string().min(1, "Feature code is required"),
    name: z.string().optional(),
    value: z.string().min(1, "Feature value is required"),
    limitValue: z.number().nullable().optional()
});

export const updateSubscriptionPlanSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Plan name must be between 3 and 50 characters")
        .max(50, "Plan name must be between 3 and 50 characters"),
    price: z
        .number()
        .min(0, "Price cannot be negative")
        .max(500000, "Price cannot exceed ₹5,00,000"),
    description: z
        .string()
        .trim()
        .min(10, "Plan summary must be between 10 and 250 characters")
        .max(250, "Plan summary must be between 10 and 250 characters"),
    isActive: z.boolean().optional(),
    features: z.array(updatePlanFeatureSchema).optional().default([])
});

export type UpdateSubscriptionPlanInput = z.infer<typeof updateSubscriptionPlanSchema>;

export const extendSubscriptionSchema = z.object({
    days: z.number().int().min(1, "Days must be at least 1").max(365, "Days cannot exceed 365").optional().default(30)
});

export type ExtendSubscriptionInput = z.infer<typeof extendSubscriptionSchema>;

export const subscribeFreeSchema = z.object({
    planId: z.string().uuid("Invalid plan ID")
});

export type SubscribeFreeInput = z.infer<typeof subscribeFreeSchema>;

export const createSubscriptionOrderSchema = z.object({
    planId: z.string().uuid("Invalid plan ID")
});

export type CreateSubscriptionOrderInput = z.infer<typeof createSubscriptionOrderSchema>;

export const verifySubscriptionPaymentSchema = z.object({
    planId: z.string().uuid("Invalid plan ID"),
    razorpayOrderId: z.string().min(1, "Razorpay order ID is required"),
    razorpayPaymentId: z.string().min(1, "Razorpay payment ID is required"),
    razorpaySignature: z.string().min(1, "Razorpay signature is required")
});

export type VerifySubscriptionPaymentInput = z.infer<typeof verifySubscriptionPaymentSchema>;
