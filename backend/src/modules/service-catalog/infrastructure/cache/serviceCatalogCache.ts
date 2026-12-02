import { redisClient } from "../../../../shared/database/redis.client";

const CACHE_TTL_SECONDS = 86400;

export async function getCatalogCache<T>(key: string): Promise<T | null> {
    if (!redisClient.isReady) return null;
    const cached = await redisClient.get(key);
    return cached ? (JSON.parse(cached) as T) : null;
}

export async function setCatalogCache<T>(key: string, value: T): Promise<void> {
    if (!redisClient.isReady) return;
    await redisClient.set(key, JSON.stringify(value), { EX: CACHE_TTL_SECONDS });
}

export async function invalidateCatalogCache(prefix: "catalog:categories:" | "catalog:services:"): Promise<void> {
    if (!redisClient.isReady) return;
    const keys: string[] = [];
    for await (const key of redisClient.scanIterator({ MATCH: `${prefix}*`, COUNT: 100 })) {
        keys.push(String(key));
    }
    if (keys.length > 0) {
        await redisClient.del(keys);
    }
}
