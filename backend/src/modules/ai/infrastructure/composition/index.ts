import { Router } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetRequestQuotationsInputDto } from "../../../quotation-submission/application/dtos/request/get-request-quotations.dto";
import { RequestQuotationsResponseDto } from "../../../quotation-submission/application/dtos/response/request-quotations-response.dto";
import { GetCustomerBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { CustomerBookingsResponseDto } from "../../../booking/application/dtos/response/customer-bookings-response.dto";
import { GetWalletDetailsInputDto } from "../../../wallet/application/dtos/response/get-wallet-details.dto";
import { WalletResponseDto } from "../../../wallet/application/dtos/response/wallet-response.dto";
import { GetCustomerServiceRequestsInputDto } from "../../../service-request/application/use-cases/getCustomerServiceRequests.useCase";
import { GetCustomerRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { CompareQuotationsTool } from "../../application/tools/compare-quotations.tool";
import { GetMyBookingsTool } from "../../application/tools/get-my-bookings.tool";
import { GetWalletBalanceTool } from "../../application/tools/get-wallet-balance.tool";
import { GetMyServiceRequestsTool } from "../../application/tools/get-my-service-requests.tool";
import { SearchKnowledgeBaseTool } from "../../application/tools/search-knowledge-base.tool";
import { createEmbeddingService } from "./adapters";
import { createKnowledgeBaseRepository } from "./repositories";
import {
    createCompareQuotationsUseCase,
    createProcessChatMessageUseCase,
    createTriageRouterUseCase,
    createGetChatHistoryUseCase
} from "./useCases";
import { createAiController } from "./controller";
import { buildAiRoute } from "../../presentation/routes/ai.routes";

export function createAiRoutes(
    getRequestQuotationsUseCase: IUseCase<GetRequestQuotationsInputDto, RequestQuotationsResponseDto>,
    getUserBookingsUseCase: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
    getWalletUseCase: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
    getServiceRequestsUseCase: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>
): Router {
    const compareQuotationsUC = createCompareQuotationsUseCase(getRequestQuotationsUseCase);

    const tools: IAgentTool[] = [
        new CompareQuotationsTool(compareQuotationsUC),
        new GetMyBookingsTool(getUserBookingsUseCase),
        new GetWalletBalanceTool(getWalletUseCase),
        new GetMyServiceRequestsTool(getServiceRequestsUseCase),
        new SearchKnowledgeBaseTool(createEmbeddingService(), createKnowledgeBaseRepository()),
    ];

    const processChatMessageUC = createProcessChatMessageUseCase(tools);
    const triageRouterUC = createTriageRouterUseCase(processChatMessageUC);
    const getChatHistoryUC = createGetChatHistoryUseCase();
    const aiController = createAiController(compareQuotationsUC, triageRouterUC, getChatHistoryUC);

    return buildAiRoute({ ai: aiController });
}

export * from "./adapters";
export * from "./useCases";
export * from "./controller";
export * from "./repositories";
