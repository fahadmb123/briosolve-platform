import { useQuery } from "@tanstack/react-query";
import { topProvidersService } from "../services/topProviders.service";
import type { TopProvidersResponse } from "../types";

export const TOP_PROVIDERS_QUERY_KEY = ["topProviders"] as const;

export function useTopProviders() {
    return useQuery<TopProvidersResponse | null>({
        queryKey: TOP_PROVIDERS_QUERY_KEY,
        queryFn: () => topProvidersService.getTopProviders(),
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 30,
        retry: 1,
    });
}
