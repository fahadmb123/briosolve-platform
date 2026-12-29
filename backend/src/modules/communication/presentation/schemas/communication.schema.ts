import { z } from "zod";
import { VALIDATION_MESSAGES } from "../../../../shared/constants/validation";

export const generateCallTokenSchema = z.object({
    roomName: z.string().min(1, VALIDATION_MESSAGES.COMMUNICATION.ROOM_NAME_IS_REQUIRED),
    participantName: z.string().optional(),
    callType: z.enum([VALIDATION_MESSAGES.COMMUNICATION.AUDIO, VALIDATION_MESSAGES.COMMUNICATION.VIDEO]).optional().default(VALIDATION_MESSAGES.COMMUNICATION.AUDIO)
});

export type GenerateCallTokenSchema = z.infer<typeof generateCallTokenSchema>;
