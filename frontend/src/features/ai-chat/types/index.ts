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
    sessionId?: string;
}

export interface AiChatSession {
    id: string;
    userId: string;
    title: string;
    createdAt: string | Date;
    updatedAt: string | Date;
}

export interface SendAiMessagePayload {
    message: string;
    serviceRequestId?: string;
    sessionId?: string;
}

export interface AiChatApiResponse {
    message: string;
    sessionId?: string;
    toolCalls?: {
        name: string;
        args?: Record<string, unknown>;
        result?: unknown;
    }[];
}

export interface AiHistoryItem {
    id: string;
    role: "user" | "model";
    content: string;
    toolCalls?: Array<{ name?: string; functionCall?: { name?: string } }> | null;
    sessionId?: string;
    createdAt: string | Date;
}
