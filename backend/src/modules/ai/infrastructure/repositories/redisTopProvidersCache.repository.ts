import { ITopProvidersCacheRepository } from "../../domain/repositories/ITopProvidersCacheRepository";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { redisClient } from "../../../../shared/database/redis.client";
import { logger } from "../../../../shared/logger/logger";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

const REDIS_KEY = INFRASTRUCTURE_CONSTANTS.AI.MARKETPLACE_FEATURED_TOP_PROVIDERS;
const DEFAULT_TTL_SECONDS = 26 * 60 * 60;

export class RedisTopProvidersCacheRepository implements ITopProvidersCacheRepository {
    async get(): Promise<TopProvidersResponseDto | null> {
        try {
            const data = await redisClient.get(REDIS_KEY);
            if (!data) return null;
            return JSON.parse(data) as TopProvidersResponseDto;
        } catch (error) {
            logger.warn({ error }, INFRASTRUCTURE_CONSTANTS.AI.ERROR_RETRIEVING_TOP_PROVIDERS_FROM_REDIS_CACHE);
            return null;
        }
    }

    async set(data: TopProvidersResponseDto, ttlSeconds: number = DEFAULT_TTL_SECONDS): Promise<void> {
        try {
            await redisClient.set(REDIS_KEY, JSON.stringify(data), { EX: ttlSeconds });
            logger.info(INFRASTRUCTURE_CONSTANTS.AI.TOP_PROVIDERS_SUCCESSFULLY_CACHED_IN_REDIS);
        } catch (error) {
            logger.error({ error }, INFRASTRUCTURE_CONSTANTS.AI.ERROR_CACHING_TOP_PROVIDERS_IN_REDIS);
        }
    }
}
