import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { CompareQuotationsUseCase } from "../../application/use-cases/insights/compareQuotations.useCase";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetCustomerBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { CustomerBookingsResponseDto } from "../../../booking/application/dtos/response/customer-bookings-response.dto";
import { GetWalletDetailsInputDto } from "../../../wallet/application/dtos/response/get-wallet-details.dto";
import { WalletResponseDto } from "../../../wallet/application/dtos/response/wallet-response.dto";
import { GetCustomerServiceRequestsInputDto } from "../../../service-request/application/use-cases/queries/getCustomerServiceRequests.useCase";
import { GetCustomerRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";
import { GetMyTicketsRequestDto, UserTicketsResponseDto } from "../../../support/application/use-cases/creation/getMyTickets.useCase";
import { ICategoryRepository } from "../../../service-catalog/domain/repositories/ICategoryRepository";
import { CompareQuotationsTool } from "../../application/tools/compare-quotations.tool";
import { GetMyBookingsTool } from "../../application/tools/get-my-bookings.tool";
import { GetWalletBalanceTool } from "../../application/tools/get-wallet-balance.tool";
import { GetMyServiceRequestsTool } from "../../application/tools/get-my-service-requests.tool";
import { GetMySupportTicketsTool } from "../../application/tools/get-my-support-tickets.tool";
import { GetAvailableServicesTool } from "../../application/tools/get-available-services.tool";
import { GetProviderLeadsTool } from "../../application/tools/get-provider-leads.tool";
import { GetProviderQuotationsTool } from "../../application/tools/get-provider-quotations.tool";
import { GetProviderBookingsTool } from "../../application/tools/get-provider-bookings.tool";
import { GetTopDemandedServicesTool } from "../../application/tools/get-top-demanded-services.tool";
import { SearchKnowledgeBaseTool } from "../../application/tools/search-knowledge-base.tool";
import { createEmbeddingService } from "./adapters";
import { createKnowledgeBaseRepository } from "./repositories";
import { createGetTopDemandedServicesUseCase } from "./useCases";
import { quotationRepository } from "../../../quotation-submission/infrastructure/composition/repositories";
import { categoryRepository } from "../../../service-catalog/infrastructure/composition/respositories";
import { getProviderServiceRequestsUseCase } from "../../../service-request/infrastructure/composition/useCases";
import { createGetProviderQuotationsUseCase } from "../../../quotation-submission/infrastructure/composition/useCases";
import { createGetProviderBookingsUseCase } from "../../../booking/infrastructure/composition/useCases";

export function createAiAgentTools(
    compareQuotationsUseCase: CompareQuotationsUseCase,
    getUserBookingsUseCase: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
    getWalletUseCase: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
    getServiceRequestsUseCase: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
    getMyTicketsUseCase: IUseCase<GetMyTicketsRequestDto, UserTicketsResponseDto>,
    _acceptQuotationUseCase?: unknown,
    customCategoryRepository?: ICategoryRepository
): IAgentTool[] {
    const activeCategoryRepo = customCategoryRepository || categoryRepository;
    const providerLeadsUC = getProviderServiceRequestsUseCase;
    const providerQuotationsUC = createGetProviderQuotationsUseCase();
    const providerBookingsUC = createGetProviderBookingsUseCase();
    const topDemandedServicesUC = createGetTopDemandedServicesUseCase();

    return [
        new CompareQuotationsTool(compareQuotationsUseCase),
        new GetMyBookingsTool(getUserBookingsUseCase),
        new GetWalletBalanceTool(getWalletUseCase),
        new GetMyServiceRequestsTool(getServiceRequestsUseCase, quotationRepository),
        new GetMySupportTicketsTool(getMyTicketsUseCase),
        new GetAvailableServicesTool(activeCategoryRepo),
        new GetProviderLeadsTool(providerLeadsUC),
        new GetProviderQuotationsTool(providerQuotationsUC),
        new GetProviderBookingsTool(providerBookingsUC),
        new GetTopDemandedServicesTool(topDemandedServicesUC),
        new SearchKnowledgeBaseTool(createEmbeddingService(), createKnowledgeBaseRepository()),
    ];
}
