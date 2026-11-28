import { TopProvidersScheduler } from "../schedulers/topProviders.scheduler";
import { ComputeTopProvidersUseCase } from "../../application/use-cases/computeTopProviders.useCase";
import { createComputeTopProvidersUseCase } from "./useCases";

export function createTopProvidersScheduler(
    computeTopProvidersUseCase?: ComputeTopProvidersUseCase
): TopProvidersScheduler {
    const compute = computeTopProvidersUseCase || createComputeTopProvidersUseCase();
    return new TopProvidersScheduler(compute);
}

export { TopProvidersScheduler };
