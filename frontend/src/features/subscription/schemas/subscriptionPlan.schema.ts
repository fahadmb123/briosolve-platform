import { z } from "zod";

export const editPlanFeatureSchema = z.object({
    id: z.string().optional(),
    code: z.string(),
    name: z.string(),
    valueType: z.enum(["BOOLEAN", "NUMERIC", "TEXT"]),
    value: z.string().min(1, { message: "Value is required" })
});

export const editSubscriptionPlanSchema = z.object({
    name: z
        .string({ message: "Plan display name is required" })
        .trim()
        .min(3, { message: "Plan name must be at least 3 characters" })
        .max(50, { message: "Plan name cannot exceed 50 characters" }),
    price: z
        .number({ message: "Please enter a valid price" })
        .min(0, { message: "Price cannot be negative" })
        .max(500000, { message: "Price cannot exceed ₹5,00,000" }),
    description: z
        .string({ message: "Marketing summary is required" })
        .trim()
        .min(10, { message: "Summary must be at least 10 characters long" })
        .max(250, { message: "Summary cannot exceed 250 characters" }),
    isFreePlan: z.boolean().optional(),
    features: z.array(editPlanFeatureSchema)
}).superRefine((data, ctx) => {
    if (!data.isFreePlan && data.price < 1) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Price must be at least ₹1 for paid tiers",
            path: ["price"]
        });
    }
    for (let i = 0; i < data.features.length; i++) {
        const feat = data.features[i];
        if (feat.valueType === "NUMERIC") {
            const rawVal = String(feat.value).trim();
            const num = Number(rawVal);
            if (rawVal === "" || isNaN(num) || !Number.isInteger(num)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Valid integer required",
                    path: ["features", i, "value"]
                });
            } else if (num < -1) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Must be ≥ 0 (or -1 for unlimited)",
                    path: ["features", i, "value"]
                });
            } else if (feat.code === "ai_assistant_access" && num > 10000000) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Tokens limit cannot exceed 10,000,000",
                    path: ["features", i, "value"]
                });
            } else if (feat.code === "ai_sessions_limit" && num > 1000) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Sessions cannot exceed 1,000",
                    path: ["features", i, "value"]
                });
            } else if (feat.code === "ai_context_length" && num > 100) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Context memory cannot exceed 100 messages",
                    path: ["features", i, "value"]
                });
            } else if (feat.code === "provider_services_limit" && num > 10000) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "Catalog services cannot exceed 10,000",
                    path: ["features", i, "value"]
                });
            }
        }
    }
});

export type EditSubscriptionPlanFormData = z.infer<typeof editSubscriptionPlanSchema>;
