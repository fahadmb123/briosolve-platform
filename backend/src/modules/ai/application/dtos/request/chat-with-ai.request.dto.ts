export interface ProcessChatMessageRequestDto {
    userId: string;
    role?: string;
    message: string;
    serviceRequestId?: string;
    sessionId?: string;
    subscriptionId?: string | null;
    contextLength?: number;
    sessionLimit?: number;
    tokenLimit?: number;
    tier?: string;
    planName?: string;
}
