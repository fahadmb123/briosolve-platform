import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const createNotificationSchema = z.object({
  recipientId: z.string().uuid(),
  type: z.enum([VALIDATION_MESSAGES.NOTIFICATION.INFO, VALIDATION_MESSAGES.NOTIFICATION.SUCCESS, VALIDATION_MESSAGES.NOTIFICATION.WARNING, VALIDATION_MESSAGES.NOTIFICATION.ERROR]),
  title: z.string().trim().min(1).max(150),
  message: z.string().trim().min(1).max(1000),
});

export const updateNotificationSchema = z
  .object({
    type: z.enum([VALIDATION_MESSAGES.NOTIFICATION.INFO, VALIDATION_MESSAGES.NOTIFICATION.SUCCESS, VALIDATION_MESSAGES.NOTIFICATION.WARNING, VALIDATION_MESSAGES.NOTIFICATION.ERROR]).optional(),
    title: z.string().trim().min(1).max(150).optional(),
    message: z.string().trim().min(1).max(1000).optional(),
    isRead: z.boolean().optional(),
    readAt: z.coerce.date().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: VALIDATION_MESSAGES.NOTIFICATION.AT_LEAST_ONE_FIELD_MUST_BE_PROVIDED_FOR_UPDATE,
  });

export const savePushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  p256dh: z.string().min(1),
  auth: z.string().min(1),
});

export const deletePushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
});
