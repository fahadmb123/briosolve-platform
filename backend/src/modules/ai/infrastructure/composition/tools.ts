import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetCustomerBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { CustomerBookingsResponseDto } from "../../../booking/application/dtos/response/customer-bookings-response.dto";
import { GetWalletDetailsInputDto } from "../../../wallet/application/dtos/response/get-wallet-details.dto";
import { WalletResponseDto } from "../../../wallet/application/dtos/response/wallet-response.dto";
import { GetCustomerServiceRequestsInputDto } from "../../../service-request/application/use-cases/getCustomerServiceRequests.useCase";
import { GetCustomerRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";
import { GetMyTicketsRequestDto, UserTicketsResponseDto } from "../../../support/application/use-cases/getMyTickets.useCase";
import { AcceptQuotationInputDto } from "../../../quotation-submission/application/dtos/request/accept-quotation.dto";
import { AcceptQuotationResponseDto } from "../../../quotation-submission/application/dtos/response/accept-quotation-response.dto";
import { CompareQuotationsTool } from "../../application/tools/compare-quotations.tool";
import { GetMyBookingsTool } from "../../application/tools/get-my-bookings.tool";
import { GetWalletBalanceTool } from "../../application/tools/get-wallet-balance.tool";
import { GetMyServiceRequestsTool } from "../../application/tools/get-my-service-requests.tool";
import { GetMySupportTicketsTool } from "../../application/tools/get-my-support-tickets.tool";
import { AcceptQuotationTool } from "../../application/tools/accept-quotation.tool";
import { SearchKnowledgeBaseTool } from "../../application/tools/search-knowledge-base.tool";
import { createEmbeddingService } from "./adapters";
import { createKnowledgeBaseRepository } from "./repositories";
import { quotationRepository } from "../../../quotation-submission/infrastructure/composition/repositories";

export function createAiAgentTools(
    compareQuotationsUseCase: CompareQuotationsUseCase,
    getUserBookingsUseCase: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
    getWalletUseCase: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
    getServiceRequestsUseCase: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
    getMyTicketsUseCase: IUseCase<GetMyTicketsRequestDto, UserTicketsResponseDto>,
    acceptQuotationUseCase?: IUseCase<AcceptQuotationInputDto, AcceptQuotationResponseDto>
): IAgentTool[] {
    const tools: IAgentTool[] = [
        new CompareQuotationsTool(compareQuotationsUseCase),
        new GetMyBookingsTool(getUserBookingsUseCase),
        new GetWalletBalanceTool(getWalletUseCase),
        new GetMyServiceRequestsTool(getServiceRequestsUseCase, quotationRepository),
        new GetMySupportTicketsTool(getMyTicketsUseCase),
        new SearchKnowledgeBaseTool(createEmbeddingService(), createKnowledgeBaseRepository()),
    ];

    if (acceptQuotationUseCase) {
        tools.push(new AcceptQuotationTool(acceptQuotationUseCase));
    }

    return tools;
}
