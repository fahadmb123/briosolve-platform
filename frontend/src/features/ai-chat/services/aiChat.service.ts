import { apiClient } from "../../../shared/api/Client";
import type { AiChatApiResponse, SendAiMessagePayload } from "../types";

export const aiChatService = {
    async sendMessage(payload: SendAiMessagePayload): Promise<AiChatApiResponse> {
        const response = await apiClient.post<{
            success: boolean;
            data: AiChatApiResponse;
        }>("/api/ai/chat", payload);
        return response.data.data;
    },

    async getHistory(limit = 20): Promise<{ role: "user" | "model"; content: string }[]> {
        const response = await apiClient.get<{
            success: boolean;
            data: { role: "user" | "model"; content: string }[];
        }>("/api/ai/chat/history", {
            params: { limit },
        });
        return response.data.data || [];
    },
};
