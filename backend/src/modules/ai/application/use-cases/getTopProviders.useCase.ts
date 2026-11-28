import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { redisClient } from "../../../../shared/database/redis.client";
import { TopProvidersResponseDto } from "../dtos/response/top-providers.response.dto";
import { ComputeTopProvidersUseCase } from "./computeTopProviders.useCase";
import { logger } from "../../../../shared/logger/logger";

const REDIS_KEY = "marketplace:featured_top_providers";

export class GetTopProvidersUseCase implements IUseCase<void, TopProvidersResponseDto> {
    constructor(
        private readonly _computeTopProvidersUseCase: ComputeTopProvidersUseCase
    ) {}

    async execute(): Promise<TopProvidersResponseDto> {
        try {
            const cachedData = await redisClient.get(REDIS_KEY);
            if (cachedData) {
                return JSON.parse(cachedData) as TopProvidersResponseDto;
            }
        } catch (error) {
            logger.warn({ error }, "Error fetching top providers from Redis, computing on-the-fly");
        }

        return await this._computeTopProvidersUseCase.execute();
    }
}
