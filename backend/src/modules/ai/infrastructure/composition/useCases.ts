import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetRequestQuotationsInputDto } from "../../../quotation-submission/application/dtos/request/get-request-quotations.dto";
import { RequestQuotationsResponseDto } from "../../../quotation-submission/application/dtos/response/request-quotations-response.dto";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { ProcessChatMessageUseCase } from "../../application/use-cases/processChatMessage.useCase";
import { TriageRouterUseCase } from "../../application/use-cases/triageRouter.useCase";
import { GetChatHistoryUseCase } from "../../application/use-cases/getChatHistory.useCase";
import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { createLlmAdapter, createAgentAdapter, createTriageIntentClassifier } from "./adapters";
import { createAiChatRepository } from "./repositories";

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
    chatRepository?: IAiChatRepository
): ProcessChatMessageUseCase {
    const adapter = agentAdapter || createAgentAdapter();
    const repo = chatRepository || createAiChatRepository();
    return new ProcessChatMessageUseCase(repo, adapter, tools);
}

export function createTriageRouterUseCase(
    processChatMessageUseCase: ProcessChatMessageUseCase,
    intentClassifier?: ITriageIntentClassifier,
    chatRepository?: IAiChatRepository
): TriageRouterUseCase {
    const classifier = intentClassifier || createTriageIntentClassifier();
    const repo = chatRepository || createAiChatRepository();
    return new TriageRouterUseCase(repo, classifier, processChatMessageUseCase);
}

export function createGetChatHistoryUseCase(
    chatRepository?: IAiChatRepository
): GetChatHistoryUseCase {
    const repo = chatRepository || createAiChatRepository();
    return new GetChatHistoryUseCase(repo);
}
