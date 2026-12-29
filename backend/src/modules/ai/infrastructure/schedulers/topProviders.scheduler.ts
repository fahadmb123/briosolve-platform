import cron, { ScheduledTask } from "node-cron";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { ITopProvidersCacheRepository } from "../../domain/repositories/ITopProvidersCacheRepository";
import type { ITopProvidersScheduler } from "./ITopProvidersScheduler";
import { logger } from "../../../../shared/logger/logger";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

const DEFAULT_DAILY_CRON = INFRASTRUCTURE_CONSTANTS.AI.STR_0_0;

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
                logger.warn(INFRASTRUCTURE_CONSTANTS.AI.PREVIOUS_TOP_PROVIDERS_CALCULATION_STILL_IN_PROG);
                return;
            }

            this._isRunning = true;
            try {
                logger.info({ cron: this._cronExpression }, INFRASTRUCTURE_CONSTANTS.AI.EXECUTING_SCHEDULED_DAILY_TOP_PROVIDERS_CALCULAT);
                await this._computeTopProvidersUseCase.execute();
            } catch (error) {
                logger.error({ error }, INFRASTRUCTURE_CONSTANTS.AI.ERROR_DURING_SCHEDULED_TOP_PROVIDERS_CALCULATION);
            } finally {
                this._isRunning = false;
            }
        });

        logger.info({ cron: this._cronExpression }, INFRASTRUCTURE_CONSTANTS.AI.TOPPROVIDERSSCHEDULER_STARTED_WITH_NODE_CRON);
    }

    private async _warmupIfNeeded(): Promise<void> {
        try {
            const cached = await this._cacheRepository.get();
            if (!cached) {
                logger.info(INFRASTRUCTURE_CONSTANTS.AI.CACHE_EMPTY_FOR_TOP_PROVIDERS_PERFORMING_INITIAL);
                await this._computeTopProvidersUseCase.execute();
            }
        } catch (error) {
            logger.warn({ error }, INFRASTRUCTURE_CONSTANTS.AI.INITIAL_WARMUP_CHECK_FOR_TOP_PROVIDERS_FAILED);
        }
    }

    stop(): void {
        if (this._cronTask) {
            this._cronTask.stop();
            this._cronTask = null;
            logger.info(INFRASTRUCTURE_CONSTANTS.AI.TOPPROVIDERSSCHEDULER_STOPPED);
        }
    }
}
