export interface ProcessChatMessageRequestDto {
    userId: string;
    role?: string;
    message: string;
    serviceRequestId?: string;
    sessionId?: string;
}
