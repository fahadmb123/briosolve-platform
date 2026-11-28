import { apiClient } from "../../../shared/api/Client";
import type { TopProvidersResponse } from "../types";

export const topProvidersService = {
    async getTopProviders(): Promise<TopProvidersResponse | null> {
        try {
            const response = await apiClient.get<{
                success: boolean;
                data: TopProvidersResponse;
            }>("/api/ai/top-providers");
            return response.data.data;
        } catch {
            return null;
        }
    }
};
