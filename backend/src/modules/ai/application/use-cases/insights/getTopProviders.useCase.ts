import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ITopProvidersCacheRepository } from "../../../domain/repositories/ITopProvidersCacheRepository";
import { TopProvidersResponseDto } from "../../dtos/response/top-providers.response.dto";
import { logger } from "../../../../../shared/logger/logger";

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
            logger.warn({ error }, "Error fetching top providers from cache, computing on-the-fly");
        }

        return await this._computeTopProvidersUseCase.execute();
    }
}
