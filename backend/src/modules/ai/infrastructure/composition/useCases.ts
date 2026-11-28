import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetRequestQuotationsInputDto } from "../../../quotation-submission/application/dtos/request/get-request-quotations.dto";
import { RequestQuotationsResponseDto } from "../../../quotation-submission/application/dtos/response/request-quotations-response.dto";
import { GetCustomerBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { CustomerBookingsResponseDto } from "../../../booking/application/dtos/response/customer-bookings-response.dto";
import { GetWalletDetailsInputDto } from "../../../wallet/application/dtos/response/get-wallet-details.dto";
import { WalletResponseDto } from "../../../wallet/application/dtos/response/wallet-response.dto";
import { GetCustomerServiceRequestsInputDto } from "../../../service-request/application/use-cases/getCustomerServiceRequests.useCase";
import { GetCustomerRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";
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
import { createGetCustomerBookingsUseCase } from "../../../booking/infrastructure/composition/useCases";
import { createGetWalletDetailsUseCase } from "../../../wallet/infrastructure/composition/useCases";
import { getCustomerServiceRequestsUseCase } from "../../../service-request/infrastructure/composition/useCases";

export function createCompareQuotationsUseCase(
    getRequestQuotationsUseCase: IUseCase<GetRequestQuotationsInputDto, RequestQuotationsResponseDto>,
    llmAdapter?: ILlmAdapter
): CompareQuotationsUseCase {
    const adapter = llmAdapter || createLlmAdapter();
    return new CompareQuotationsUseCase(getRequestQuotationsUseCase, adapter);
}

export function createProcessChatMessageUseCase(
    compareQuotationsUseCase: CompareQuotationsUseCase,
    getUserBookingsUseCase?: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
    getWalletUseCase?: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
    getServiceRequestsUseCase?: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
    agentAdapter?: IAgentAdapter,
    chatRepository?: IAiChatRepository,
    embeddingService?: IEmbeddingService,
    knowledgeBaseRepository?: IKnowledgeBaseRepository
): ProcessChatMessageUseCase {
    const adapter = agentAdapter || createAgentAdapter();
    const repo = chatRepository || createAiChatRepository();
    const bookingsUC = getUserBookingsUseCase || createGetCustomerBookingsUseCase();
    const walletUC = getWalletUseCase || createGetWalletDetailsUseCase();
    const requestsUC = getServiceRequestsUseCase || getCustomerServiceRequestsUseCase;
    const embed = embeddingService || createEmbeddingService();
    const kbRepo = knowledgeBaseRepository || createKnowledgeBaseRepository();

    return new ProcessChatMessageUseCase(
        repo,
        adapter,
        compareQuotationsUseCase,
        bookingsUC,
        walletUC,
        requestsUC,
        embed,
        kbRepo
    );
}

export function createTriageRouterUseCase(
    processChatMessageUseCase: ProcessChatMessageUseCase,
    getUserBookingsUseCase?: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
    getWalletUseCase?: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
    getServiceRequestsUseCase?: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
    intentClassifier?: ITriageIntentClassifier,
    agentAdapter?: IAgentAdapter,
    chatRepository?: IAiChatRepository,
    embeddingService?: IEmbeddingService,
    knowledgeBaseRepository?: IKnowledgeBaseRepository,
    compareQuotationsUseCase?: CompareQuotationsUseCase
): TriageRouterUseCase {
    const classifier = intentClassifier || createTriageIntentClassifier();
    const adapter = agentAdapter || createAgentAdapter();
    const repo = chatRepository || createAiChatRepository();
    const bookingsUC = getUserBookingsUseCase || createGetCustomerBookingsUseCase();
    const walletUC = getWalletUseCase || createGetWalletDetailsUseCase();
    const requestsUC = getServiceRequestsUseCase || getCustomerServiceRequestsUseCase;
    const embed = embeddingService || createEmbeddingService();
    const kbRepo = knowledgeBaseRepository || createKnowledgeBaseRepository();

    return new TriageRouterUseCase(
        repo,
        classifier,
        adapter,
        processChatMessageUseCase,
        bookingsUC,
        walletUC,
        requestsUC,
        embed,
        kbRepo,
        compareQuotationsUseCase
    );
}

export function createGetChatHistoryUseCase(
    chatRepository?: IAiChatRepository
): GetChatHistoryUseCase {
    const repo = chatRepository || createAiChatRepository();
    return new GetChatHistoryUseCase(repo);
}
