import cron, { ScheduledTask } from "node-cron";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { ITopProvidersCacheRepository } from "../../domain/repositories/ITopProvidersCacheRepository";
import { logger } from "../../../../shared/logger/logger";

const DEFAULT_DAILY_CRON = "0 0 * * *";

export interface ITopProvidersScheduler {
    start(): void;
    stop(): void;
}

export class TopProvidersScheduler implements ITopProvidersScheduler {
    private _cronTask: ScheduledTask | null = null;
    private _isRunning = false;

    constructor(
        private readonly _computeTopProvidersUseCase: IUseCase<void, TopProvidersResponseDto>,
        private readonly _cacheRepository: ITopProvidersCacheRepository,
        private readonly _cronExpression: string = DEFAULT_DAILY_CRON
    ) {}

    start(): void {
        this._warmupIfNeeded();

        this._cronTask = cron.schedule(this._cronExpression, async () => {
            if (this._isRunning) {
                logger.warn("Previous top providers calculation still in progress, skipping scheduled run");
                return;
            }

            this._isRunning = true;
            try {
                logger.info({ cron: this._cronExpression }, "Executing scheduled daily top providers calculation");
                await this._computeTopProvidersUseCase.execute();
            } catch (error) {
                logger.error({ error }, "Error during scheduled top providers calculation");
            } finally {
                this._isRunning = false;
            }
        });

        logger.info({ cron: this._cronExpression }, "TopProvidersScheduler started with node-cron");
    }

    private async _warmupIfNeeded(): Promise<void> {
        try {
            const cached = await this._cacheRepository.get();
            if (!cached) {
                logger.info("Cache empty for top providers, performing initial warmup calculation");
                await this._computeTopProvidersUseCase.execute();
            }
        } catch (error) {
            logger.warn({ error }, "Initial warmup check for top providers failed");
        }
    }

    stop(): void {
        if (this._cronTask) {
            this._cronTask.stop();
            this._cronTask = null;
            logger.info("TopProvidersScheduler stopped");
        }
    }
}
