import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const getMyBookingsToolSchema = z.object({
    status: z.enum([VALIDATION_MESSAGES.AI.ACTIVE, VALIDATION_MESSAGES.AI.COMPLETED, VALIDATION_MESSAGES.AI.ALL]).optional(),
});

export type GetMyBookingsToolInput = z.infer<typeof getMyBookingsToolSchema>;

export const getWalletBalanceToolSchema = z.object({});

export type GetWalletBalanceToolInput = z.infer<typeof getWalletBalanceToolSchema>;

export const getMyServiceRequestsToolSchema = z.object({
    status: z.string().optional(),
});

export type GetMyServiceRequestsToolInput = z.infer<typeof getMyServiceRequestsToolSchema>;
