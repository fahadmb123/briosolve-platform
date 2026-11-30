import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetRequestQuotationsInputDto } from "../../../quotation-submission/application/dtos/request/get-request-quotations.dto";
import { RequestQuotationsResponseDto } from "../../../quotation-submission/application/dtos/response/request-quotations-response.dto";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { ProcessChatMessageUseCase } from "../../application/use-cases/processChatMessage.useCase";
import { TriageRouterUseCase } from "../../application/use-cases/triageRouter.useCase";
import { GetChatHistoryUseCase } from "../../application/use-cases/getChatHistory.useCase";
import { CreateAiChatSessionUseCase } from "../../application/use-cases/createAiChatSession.useCase";
import { GetUserAiChatSessionsUseCase } from "../../application/use-cases/getUserAiChatSessions.useCase";
import { DeleteAiChatSessionUseCase } from "../../application/use-cases/deleteAiChatSession.useCase";
import { ComputeTopProvidersUseCase } from "../../application/use-cases/computeTopProviders.useCase";
import { GetTopProvidersUseCase } from "../../application/use-cases/getTopProviders.useCase";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../domain/repositories/IAiChatSessionRepository";
import { IFeaturedProvidersRepository } from "../../domain/repositories/IFeaturedProvidersRepository";
import { ITopProvidersCacheRepository } from "../../domain/repositories/ITopProvidersCacheRepository";
import { ITopDemandedServicesRepository } from "../../domain/repositories/ITopDemandedServicesRepository";
import { GetTopDemandedServicesUseCase } from "../../application/use-cases/getTopDemandedServices.useCase";
import { GetAiUsageUseCase } from "../../application/use-cases/getAiUsage.useCase";
import { createLlmAdapter, createAgentAdapter, createTriageIntentClassifier } from "./adapters";
import { createAiChatRepository, createAiChatSessionRepository, createFeaturedProvidersRepository, createTopProvidersCacheRepository, createTopDemandedServicesRepository } from "./repositories";
import { aiUsageRepository } from "../../../subscription/infrastructure/composition/repositories";
import { IAiUsageRepository } from "../../../subscription/domain/repositories/IAiUsageRepository";

export function createCompareQuotationsUseCase(
    getRequestQuotationsUseCase: IUseCase<GetRequestQuotationsInputDto, RequestQuotationsResponseDto>,
    llmAdapter?: ILlmAdapter
): CompareQuotationsUseCase {
    const adapter = llmAdapter || createLlmAdapter();
    return new CompareQuotationsUseCase(getRequestQuotationsUseCase, adapter);
}

export function createProcessChatMessageUseCase(
    tools: IAgentTool[],
    agentAdapter?: IAgentAdapter,
    chatRepository?: IAiChatRepository,
    sessionRepository?: IAiChatSessionRepository,
    llmAdapter?: ILlmAdapter,
    usageRepository?: IAiUsageRepository
): ProcessChatMessageUseCase {
    const adapter = agentAdapter || createAgentAdapter();
    const repo = chatRepository || createAiChatRepository();
    const sessionRepo = sessionRepository || createAiChatSessionRepository();
    const llm = llmAdapter || createLlmAdapter();
    const usageRepo = usageRepository || aiUsageRepository;
    return new ProcessChatMessageUseCase(repo, sessionRepo, adapter, tools, llm, usageRepo);
}

export function createTriageRouterUseCase(
    processChatMessageUseCase: ProcessChatMessageUseCase,
    intentClassifier?: ITriageIntentClassifier,
    chatRepository?: IAiChatRepository,
    sessionRepository?: IAiChatSessionRepository
): TriageRouterUseCase {
    const classifier = intentClassifier || createTriageIntentClassifier();
    const repo = chatRepository || createAiChatRepository();
    const sessionRepo = sessionRepository || createAiChatSessionRepository();
    return new TriageRouterUseCase(repo, sessionRepo, classifier, processChatMessageUseCase);
}

export function createGetChatHistoryUseCase(
    chatRepository?: IAiChatRepository
): GetChatHistoryUseCase {
    const repo = chatRepository || createAiChatRepository();
    return new GetChatHistoryUseCase(repo);
}

export function createCreateAiChatSessionUseCase(
    sessionRepository?: IAiChatSessionRepository
): CreateAiChatSessionUseCase {
    const repo = sessionRepository || createAiChatSessionRepository();
    return new CreateAiChatSessionUseCase(repo);
}

export function createGetUserAiChatSessionsUseCase(
    sessionRepository?: IAiChatSessionRepository
): GetUserAiChatSessionsUseCase {
    const repo = sessionRepository || createAiChatSessionRepository();
    return new GetUserAiChatSessionsUseCase(repo);
}

export function createDeleteAiChatSessionUseCase(
    sessionRepository?: IAiChatSessionRepository
): DeleteAiChatSessionUseCase {
    const repo = sessionRepository || createAiChatSessionRepository();
    return new DeleteAiChatSessionUseCase(repo);
}

export function createComputeTopProvidersUseCase(
    repository?: IFeaturedProvidersRepository,
    llmAdapter?: ILlmAdapter,
    cacheRepository?: ITopProvidersCacheRepository
): ComputeTopProvidersUseCase {
    const repo = repository || createFeaturedProvidersRepository();
    const llm = llmAdapter || createLlmAdapter();
    const cache = cacheRepository || createTopProvidersCacheRepository();
    return new ComputeTopProvidersUseCase(repo, llm, cache);
}

export function createGetTopProvidersUseCase(
    cacheRepository?: ITopProvidersCacheRepository,
    computeTopProvidersUseCase?: IUseCase<void, TopProvidersResponseDto>
): GetTopProvidersUseCase {
    const cache = cacheRepository || createTopProvidersCacheRepository();
    const compute = computeTopProvidersUseCase || createComputeTopProvidersUseCase(undefined, undefined, cache);
    return new GetTopProvidersUseCase(cache, compute);
}

export function createGetTopDemandedServicesUseCase(
    repository?: ITopDemandedServicesRepository
): GetTopDemandedServicesUseCase {
    const repo = repository || createTopDemandedServicesRepository();
    return new GetTopDemandedServicesUseCase(repo);
}

export function createGetAiUsageUseCase(
    usageRepository?: IAiUsageRepository
): GetAiUsageUseCase {
    const usageRepo = usageRepository || aiUsageRepository;
    return new GetAiUsageUseCase(usageRepo);
}
