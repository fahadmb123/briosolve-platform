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
    getUserBookingsUseCase?: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
    getWalletUseCase?: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
    getServiceRequestsUseCase?: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>
): Router {
    const compareQuotationsUC = createCompareQuotationsUseCase(getRequestQuotationsUseCase);
    const processChatMessageUC = createProcessChatMessageUseCase(
        compareQuotationsUC,
        getUserBookingsUseCase,
        getWalletUseCase,
        getServiceRequestsUseCase
    );
    const triageRouterUC = createTriageRouterUseCase(
        processChatMessageUC,
        getUserBookingsUseCase,
        getWalletUseCase,
        getServiceRequestsUseCase,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        compareQuotationsUC
    );
    const getChatHistoryUC = createGetChatHistoryUseCase();
    const aiController = createAiController(compareQuotationsUC, triageRouterUC, getChatHistoryUC);
    return buildAiRoute({ ai: aiController });
}

export * from "./adapters";
export * from "./useCases";
export * from "./controller";
export * from "./repositories";
