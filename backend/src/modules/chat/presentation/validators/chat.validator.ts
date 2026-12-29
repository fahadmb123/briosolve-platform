import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const startConversationSchema = z.object({
  recipientId: z.string().uuid(),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(5000),
  messageType: z.enum([VALIDATION_MESSAGES.CHAT.TEXT, VALIDATION_MESSAGES.CHAT.IMAGE, VALIDATION_MESSAGES.CHAT.FILE]).default(VALIDATION_MESSAGES.CHAT.TEXT),
});

