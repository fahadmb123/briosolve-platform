export interface ProcessChatMessageResponseDto {
    message: string;
    toolCalls?: Array<{
        name: string;
        args: Record<string, unknown>;
        result?: unknown;
    }>;
}
