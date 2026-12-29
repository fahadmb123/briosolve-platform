import { redisClient } from "../../../../shared/database/redis.client";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

const CACHE_TTL_SECONDS = 86400;
const CACHE_PREFIX = INFRASTRUCTURE_CONSTANTS.SUBSCRIPTION.SUBSCRIPTION_PLANS;

export async function getSubscriptionPlansCache<T>(key: string): Promise<T | null> {
    if (!redisClient.isReady) return null;
    const cached = await redisClient.get(`${CACHE_PREFIX}${key}`);
    return cached ? (JSON.parse(cached) as T) : null;
}

export async function setSubscriptionPlansCache<T>(key: string, value: T): Promise<void> {
    if (!redisClient.isReady) return;
    await redisClient.set(`${CACHE_PREFIX}${key}`, JSON.stringify(value), { EX: CACHE_TTL_SECONDS });
}

export async function invalidateSubscriptionPlansCache(): Promise<void> {
    if (!redisClient.isReady) return;
    const keys: string[] = [];
    for await (const key of redisClient.scanIterator({ MATCH: `${CACHE_PREFIX}*`, COUNT: 100 })) {
        keys.push(String(key));
    }
    if (keys.length > 0) {
        await redisClient.del(keys);
    }
}
