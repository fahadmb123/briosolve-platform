import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ITopProvidersCacheRepository } from "../../../domain/repositories/ITopProvidersCacheRepository";
import { TopProvidersResponseDto } from "../../dtos/response/top-providers.response.dto";
import { logger } from "../../../../../shared/logger/logger";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class GetTopProvidersUseCase implements IUseCase<void, TopProvidersResponseDto> {
    constructor(
        private readonly _cacheRepository: ITopProvidersCacheRepository,
        private readonly _computeTopProvidersUseCase: IUseCase<void, TopProvidersResponseDto>
    ) {}

    async execute(): Promise<TopProvidersResponseDto> {
        try {
            const cachedData = await this._cacheRepository.get();
            if (cachedData) {
                return cachedData;
            }
        } catch (error) {
            logger.warn({ error }, APPLICATION_CONSTANTS.AI.ERROR_FETCHING_TOP_PROVIDERS_FROM_CACHE_COMPUTIN);
        }

        return await this._computeTopProvidersUseCase.execute();
    }
}
