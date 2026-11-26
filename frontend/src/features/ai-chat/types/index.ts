export interface AiChatMessageItem {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
    toolCalls?: {
        name: string;
        args?: Record<string, unknown>;
        result?: unknown;
    }[];
    status?: "sending" | "sent" | "error";
}

export interface SendAiMessagePayload {
    message: string;
    serviceRequestId?: string;
}

export interface AiChatApiResponse {
    message: string;
    toolCalls?: {
        name: string;
        args?: Record<string, unknown>;
        result?: unknown;
    }[];
}
