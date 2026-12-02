
import { createClient } from "redis";
import { logger } from "../logger/logger";

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
    throw new Error("REDIS_URL environment variable is not configured");
}

let lastErrorLogTime = 0;
const ERROR_LOG_INTERVAL_MS = 30_000;

let isConnected = false;

export const redisClient = createClient({
    url: redisUrl,
    socket: {
        reconnectStrategy: (retries) => {
            return Math.min(retries * 1000, 10_000);
        },
    },
});

redisClient.on("connect", () => {
    logger.info("Redis socket connected");
});

redisClient.on("ready", () => {
    isConnected = true;
    logger.info("Redis connection ready");
});

redisClient.on("end", () => {
    isConnected = false;
    logger.warn("Redis connection ended");
});

redisClient.on("error", (error) => {
    const now = Date.now();

    if (isConnected) {
        isConnected = false;
        logger.error({ err: error }, "Redis connection lost");
        lastErrorLogTime = now;
        return;
    }

    if (now - lastErrorLogTime >= ERROR_LOG_INTERVAL_MS) {
        lastErrorLogTime = now;

        logger.warn(
            { err: error },
            "Redis connection failed; retrying in background"
        );
    }
});

export const connectRedis = async (
    timeoutMs = 5000
): Promise<void> => {
    if (redisClient.isReady) {
        return;
    }

    if (redisClient.isOpen) {
        throw new Error("Redis client is already connecting but not ready");
    }

    let timeout: ReturnType<typeof setTimeout> | undefined;

    try {
        await Promise.race([
            redisClient.connect(),

            new Promise<never>((_, reject) => {
                timeout = setTimeout(() => {
                    reject(
                        new Error(
                            `Redis connection timed out after ${timeoutMs}ms`
                        )
                    );
                }, timeoutMs);
            }),
        ]);
    } finally {
        if (timeout) {
            clearTimeout(timeout);
        }
    }
};
