import { ITopProvidersCacheRepository } from "../../domain/repositories/ITopProvidersCacheRepository";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { redisClient } from "../../../../shared/database/redis.client";
import { logger } from "../../../../shared/logger/logger";

const REDIS_KEY = "marketplace:featured_top_providers";
const DEFAULT_TTL_SECONDS = 26 * 60 * 60;

export class RedisTopProvidersCacheRepository implements ITopProvidersCacheRepository {
    async get(): Promise<TopProvidersResponseDto | null> {
        try {
            const data = await redisClient.get(REDIS_KEY);
            if (!data) return null;
            return JSON.parse(data) as TopProvidersResponseDto;
        } catch (error) {
            logger.warn({ error }, "Error retrieving top providers from Redis cache");
            return null;
        }
    }

    async set(data: TopProvidersResponseDto, ttlSeconds: number = DEFAULT_TTL_SECONDS): Promise<void> {
        try {
            await redisClient.set(REDIS_KEY, JSON.stringify(data), { EX: ttlSeconds });
            logger.info("Top providers successfully cached in Redis");
        } catch (error) {
            logger.error({ error }, "Error caching top providers in Redis");
        }
    }
}
