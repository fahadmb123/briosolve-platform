export interface ProcessChatMessageRequestDto {
    userId: string;
    message: string;
    serviceRequestId?: string;
}
