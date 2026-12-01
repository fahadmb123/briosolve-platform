export interface ProcessChatMessageResponseDto {
    message: string;
    sessionId?: string;
    toolCalls?: Array<{
        name: string;
        args: Record<string, unknown>;
        result?: unknown;
    }>;
}
