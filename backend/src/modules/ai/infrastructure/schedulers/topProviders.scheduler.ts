import { ComputeTopProvidersUseCase } from "../../application/use-cases/computeTopProviders.useCase";
import { redisClient } from "../../../../shared/database/redis.client";
import { logger } from "../../../../shared/logger/logger";

const REDIS_KEY = "marketplace:featured_top_providers";
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export class TopProvidersScheduler {
    private _intervalId: NodeJS.Timeout | null = null;

    constructor(
        private readonly _computeTopProvidersUseCase: ComputeTopProvidersUseCase
    ) {}

    start(): void {
        this._warmupIfNeeded();

        this._intervalId = setInterval(async () => {
            try {
                logger.info("Executing 24-hour scheduled top providers calculation");
                await this._computeTopProvidersUseCase.execute();
            } catch (error) {
                logger.error({ error }, "Error during 24-hour top providers scheduled execution");
            }
        }, TWENTY_FOUR_HOURS_MS);

        if (this._intervalId.unref) {
            this._intervalId.unref();
        }

        logger.info("TopProvidersScheduler started (24-hour interval)");
    }

    private async _warmupIfNeeded(): Promise<void> {
        try {
            const cached = await redisClient.get(REDIS_KEY);
            if (!cached) {
                logger.info("Redis cache empty for top providers, performing initial computation");
                await this._computeTopProvidersUseCase.execute();
            }
        } catch (error) {
            logger.warn({ error }, "Initial warmup check for top providers failed");
        }
    }

    stop(): void {
        if (this._intervalId) {
            clearInterval(this._intervalId);
            this._intervalId = null;
            logger.info("TopProvidersScheduler stopped");
        }
    }
}
