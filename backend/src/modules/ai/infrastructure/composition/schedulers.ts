import { TopProvidersScheduler } from "../schedulers/topProviders.scheduler";
import type { ITopProvidersScheduler } from "../schedulers/ITopProvidersScheduler";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { ITopProvidersCacheRepository } from "../../domain/repositories/ITopProvidersCacheRepository";
import { createComputeTopProvidersUseCase } from "./useCases";
import { createTopProvidersCacheRepository } from "./repositories";

export function createTopProvidersScheduler(
    computeTopProvidersUseCase?: IUseCase<void, TopProvidersResponseDto>,
    cacheRepository?: ITopProvidersCacheRepository,
    cronExpression?: string
): ITopProvidersScheduler {
    const cache = cacheRepository || createTopProvidersCacheRepository();
    const compute = computeTopProvidersUseCase || createComputeTopProvidersUseCase(undefined, undefined, cache);
    return new TopProvidersScheduler(compute, cache, cronExpression);
}

export { TopProvidersScheduler };
export type { ITopProvidersScheduler };
