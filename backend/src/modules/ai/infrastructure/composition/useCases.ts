import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetRequestQuotationsInputDto } from "../../../quotation-submission/application/dtos/request/get-request-quotations.dto";
import { RequestQuotationsResponseDto } from "../../../quotation-submission/application/dtos/response/request-quotations-response.dto";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { ProcessChatMessageUseCase } from "../../application/use-cases/processChatMessage.useCase";
import { TriageRouterUseCase } from "../../application/use-cases/triageRouter.useCase";
import { GetChatHistoryUseCase } from "../../application/use-cases/getChatHistory.useCase";
import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { createLlmAdapter, createAgentAdapter, createTriageIntentClassifier, createEmbeddingService } from "./adapters";
import { createAiChatRepository, createKnowledgeBaseRepository } from "./repositories";

export function createCompareQuotationsUseCase(
    getRequestQuotationsUseCase: IUseCase<GetRequestQuotationsInputDto, RequestQuotationsResponseDto>,
    llmAdapter?: ILlmAdapter
): CompareQuotationsUseCase {
    const adapter = llmAdapter || createLlmAdapter();
    return new CompareQuotationsUseCase(getRequestQuotationsUseCase, adapter);
}

export function createProcessChatMessageUseCase(
    compareQuotationsUseCase: CompareQuotationsUseCase,
    agentAdapter?: IAgentAdapter,
    chatRepository?: IAiChatRepository
): ProcessChatMessageUseCase {
    const adapter = agentAdapter || createAgentAdapter();
    const repo = chatRepository || createAiChatRepository();
    return new ProcessChatMessageUseCase(repo, adapter, compareQuotationsUseCase);
}

export function createTriageRouterUseCase(
    processChatMessageUseCase: ProcessChatMessageUseCase,
    intentClassifier?: ITriageIntentClassifier,
    agentAdapter?: IAgentAdapter,
    chatRepository?: IAiChatRepository,
    embeddingService?: IEmbeddingService,
    knowledgeBaseRepository?: IKnowledgeBaseRepository
): TriageRouterUseCase {
    const classifier = intentClassifier || createTriageIntentClassifier();
    const adapter = agentAdapter || createAgentAdapter();
    const repo = chatRepository || createAiChatRepository();
    const embed = embeddingService || createEmbeddingService();
    const kbRepo = knowledgeBaseRepository || createKnowledgeBaseRepository();
    return new TriageRouterUseCase(repo, classifier, adapter, processChatMessageUseCase, embed, kbRepo);
}

export function createGetChatHistoryUseCase(
    chatRepository?: IAiChatRepository
): GetChatHistoryUseCase {
    const repo = chatRepository || createAiChatRepository();
    return new GetChatHistoryUseCase(repo);
}
