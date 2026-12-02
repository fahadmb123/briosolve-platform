import { redisClient } from "../../database/redis.client";

const PRESENCE_KEY_PREFIX = "presence:sockets:";
const PRESENCE_TTL_SECONDS = 86400;

export class PresenceTracker {
    private static readonly userSockets = new Map<string, Set<string>>();

    static async isOnline(userId: string): Promise<boolean> {
        const id = String(userId).trim();
        if (redisClient.isReady) {
            const count = await redisClient.sCard(`${PRESENCE_KEY_PREFIX}${id}`);
            return count > 0;
        }
        return (this.userSockets.get(id)?.size ?? 0) > 0;
    }

    static async add(userId: string, socketId: string): Promise<boolean> {
        const id = String(userId).trim();
        if (redisClient.isReady) {
            const key = `${PRESENCE_KEY_PREFIX}${id}`;
            const prevCount = await redisClient.sCard(key);
            await redisClient.sAdd(key, socketId);
            await redisClient.expire(key, PRESENCE_TTL_SECONDS);
            return prevCount === 0;
        }
        let set = this.userSockets.get(id);
        if (!set) {
            set = new Set();
            this.userSockets.set(id, set);
        }
        const wasEmpty = set.size === 0;
        set.add(socketId);
        return wasEmpty;
    }

    static async remove(userId: string, socketId: string): Promise<boolean> {
        const id = String(userId).trim();
        if (redisClient.isReady) {
            const key = `${PRESENCE_KEY_PREFIX}${id}`;
            const removed = await redisClient.sRem(key, socketId);
            if (removed === 0) return false;
            const remaining = await redisClient.sCard(key);
            if (remaining === 0) {
                await redisClient.del(key);
                return true;
            }
            return false;
        }
        const set = this.userSockets.get(id);
        if (!set) return false;
        set.delete(socketId);
        if (set.size === 0) {
            this.userSockets.delete(id);
            return true;
        }
        return false;
    }

    static async setOffline(userId: string): Promise<boolean> {
        const id = String(userId).trim();
        if (redisClient.isReady) {
            const deleted = await redisClient.del(`${PRESENCE_KEY_PREFIX}${id}`);
            return deleted > 0;
        }
        const existed = this.userSockets.has(id);
        this.userSockets.delete(id);
        return existed;
    }
}
