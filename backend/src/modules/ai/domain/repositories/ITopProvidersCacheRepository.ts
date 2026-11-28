import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";

export interface ITopProvidersCacheRepository {
    get(): Promise<TopProvidersResponseDto | null>;
    set(data: TopProvidersResponseDto, ttlSeconds?: number): Promise<void>;
}
