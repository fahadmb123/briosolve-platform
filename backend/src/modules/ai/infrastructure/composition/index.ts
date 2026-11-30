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
import { GetMyTicketsRequestDto, UserTicketsResponseDto } from "../../../support/application/use-cases/getMyTickets.useCase";
import { AcceptQuotationInputDto } from "../../../quotation-submission/application/dtos/request/accept-quotation.dto";
import { AcceptQuotationResponseDto } from "../../../quotation-submission/application/dtos/response/accept-quotation-response.dto";
import { createAiAgentTools } from "./tools";
import {
    createCompareQuotationsUseCase,
    createProcessChatMessageUseCase,
    createTriageRouterUseCase,
    createGetChatHistoryUseCase,
    createCreateAiChatSessionUseCase,
    createGetUserAiChatSessionsUseCase,
    createDeleteAiChatSessionUseCase,
    createGetTopProvidersUseCase,
    createComputeTopProvidersUseCase,
    createGetTopDemandedServicesUseCase,
    createGetAiUsageUseCase
} from "./useCases";
import { createAiController } from "./controller";
import { buildAiRoute } from "../../presentation/routes/ai.routes";
import { createTopProvidersScheduler } from "./schedulers";

export function createAiRoutes(
    getRequestQuotationsUseCase: IUseCase<GetRequestQuotationsInputDto, RequestQuotationsResponseDto>,
    getUserBookingsUseCase: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
    getWalletUseCase: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
    getServiceRequestsUseCase: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
    getMyTicketsUseCase: IUseCase<GetMyTicketsRequestDto, UserTicketsResponseDto>,
    acceptQuotationUseCase?: IUseCase<AcceptQuotationInputDto, AcceptQuotationResponseDto>
): Router {
    const compareQuotationsUC = createCompareQuotationsUseCase(getRequestQuotationsUseCase);
    const tools = createAiAgentTools(
        compareQuotationsUC,
        getUserBookingsUseCase,
        getWalletUseCase,
        getServiceRequestsUseCase,
        getMyTicketsUseCase,
        acceptQuotationUseCase
    );
    const processChatMessageUC = createProcessChatMessageUseCase(tools);
    const triageRouterUC = createTriageRouterUseCase(processChatMessageUC);
    const getChatHistoryUC = createGetChatHistoryUseCase();
    const createSessionUC = createCreateAiChatSessionUseCase();
    const getUserSessionsUC = createGetUserAiChatSessionsUseCase();
    const deleteSessionUC = createDeleteAiChatSessionUseCase();
    const getTopProvidersUC = createGetTopProvidersUseCase();
    const getTopDemandedServicesUC = createGetTopDemandedServicesUseCase();
    const getAiUsageUC = createGetAiUsageUseCase();

    const aiController = createAiController(
        compareQuotationsUC,
        triageRouterUC,
        getChatHistoryUC,
        createSessionUC,
        getUserSessionsUC,
        deleteSessionUC,
        getTopProvidersUC,
        getTopDemandedServicesUC,
        getAiUsageUC
    );

    return buildAiRoute({ ai: aiController });
}

export * from "./adapters";
export * from "./useCases";
export * from "./tools";
export * from "./controller";
export * from "./repositories";
export * from "./schedulers";
