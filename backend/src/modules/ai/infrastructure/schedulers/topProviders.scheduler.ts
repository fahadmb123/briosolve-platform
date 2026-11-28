import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { ITopProvidersCacheRepository } from "../../domain/repositories/ITopProvidersCacheRepository";
import { logger } from "../../../../shared/logger/logger";

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export interface ITopProvidersScheduler {
    start(): void;
    stop(): void;
}

export class TopProvidersScheduler implements ITopProvidersScheduler {
    private _intervalId: NodeJS.Timeout | null = null;

    constructor(
        private readonly _computeTopProvidersUseCase: IUseCase<void, TopProvidersResponseDto>,
        private readonly _cacheRepository: ITopProvidersCacheRepository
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
            const cached = await this._cacheRepository.get();
            if (!cached) {
                logger.info("Cache empty for top providers, performing initial computation");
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
