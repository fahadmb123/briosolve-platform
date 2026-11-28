import { z } from "zod";

export const getMyBookingsToolSchema = z.object({
    status: z.enum(["ACTIVE", "COMPLETED", "ALL"]).optional(),
});

export type GetMyBookingsToolInput = z.infer<typeof getMyBookingsToolSchema>;

export const getWalletBalanceToolSchema = z.object({});

export type GetWalletBalanceToolInput = z.infer<typeof getWalletBalanceToolSchema>;

export const getMyServiceRequestsToolSchema = z.object({
    status: z.string().optional(),
});

export type GetMyServiceRequestsToolInput = z.infer<typeof getMyServiceRequestsToolSchema>;
