import { apiClient } from "../../../shared/api/Client";
import type { AiChatApiResponse, AiChatSession, AiHistoryItem, SendAiMessagePayload } from "../types";

export const aiChatService = {
    async sendMessage(payload: SendAiMessagePayload): Promise<AiChatApiResponse> {
        const response = await apiClient.post<{
            success: boolean;
            data: AiChatApiResponse;
        }>("/api/ai/chat", payload);
        return response.data.data;
    },

    async getHistory(limit = 20, sessionId?: string, offset?: number, before?: string): Promise<AiHistoryItem[]> {
        const params: Record<string, unknown> = { limit };
        if (sessionId) {
            params.sessionId = sessionId;
        }
        if (offset !== undefined && offset > 0) {
            params.offset = offset;
        }
        if (before) {
            params.before = before;
        }
        const response = await apiClient.get<{
            success: boolean;
            data: AiHistoryItem[];
        }>("/api/ai/chat/history", {
            params,
        });
        return response.data.data || [];
    },

    async getSessions(): Promise<AiChatSession[]> {
        const response = await apiClient.get<{
            success: boolean;
            data: AiChatSession[];
        }>("/api/ai/chat/sessions");
        return response.data.data || [];
    },

    async createSession(title?: string): Promise<AiChatSession> {
        const response = await apiClient.post<{
            success: boolean;
            data: AiChatSession;
        }>("/api/ai/chat/sessions", {
            title,
        });
        return response.data.data;
    },

    async deleteSession(sessionId: string): Promise<void> {
        await apiClient.delete(`/api/ai/chat/sessions/${sessionId}`);
    },
};
