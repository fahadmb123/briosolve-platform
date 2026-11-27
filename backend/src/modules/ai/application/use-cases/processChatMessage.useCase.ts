import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { CompareQuotationsUseCase } from "./compareQuotations.useCase";
import { CompareQuotationsTool } from "../tools/compare-quotations.tool";
import { SearchKnowledgeBaseTool } from "../tools/search-knowledge-base.tool";
import { GetMyBookingsTool } from "../tools/get-my-bookings.tool";
import { GetWalletBalanceTool } from "../tools/get-wallet-balance.tool";
import { GetMyServiceRequestsTool } from "../tools/get-my-service-requests.tool";
import { GetCustomerBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { CustomerBookingsResponseDto } from "../../../booking/application/dtos/response/customer-bookings-response.dto";
import { GetWalletDetailsInputDto } from "../../../wallet/application/dtos/response/get-wallet-details.dto";
import { WalletResponseDto } from "../../../wallet/application/dtos/response/wallet-response.dto";
import { GetCustomerServiceRequestsInputDto } from "../../../service-request/application/use-cases/getCustomerServiceRequests.useCase";
import { GetCustomerRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";

export class ProcessChatMessageUseCase implements IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto> {
    constructor(
        private readonly _chatRepository: IAiChatRepository,
        private readonly _agentAdapter: IAgentAdapter,
        private readonly _compareQuotationsUseCase: CompareQuotationsUseCase,
        private readonly _getUserBookingsUseCase?: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
        private readonly _getWalletUseCase?: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
        private readonly _getServiceRequestsUseCase?: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
        private readonly _embeddingService?: IEmbeddingService,
        private readonly _knowledgeBaseRepository?: IKnowledgeBaseRepository
    ) { }

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        try {
            const history = await this._chatRepository.findLastMessagesByUserId(input.userId, 15);

            await this._chatRepository.save({
                userId: input.userId,
                role: "user",
                content: input.message,
            });

            const tools: IAgentTool[] = [
                new CompareQuotationsTool(this._compareQuotationsUseCase, input.serviceRequestId),
            ];

            if (this._getUserBookingsUseCase) {
                tools.push(new GetMyBookingsTool(this._getUserBookingsUseCase));
            }

            if (this._getWalletUseCase) {
                tools.push(new GetWalletBalanceTool(this._getWalletUseCase));
            }

            if (this._getServiceRequestsUseCase) {
                tools.push(new GetMyServiceRequestsTool(this._getServiceRequestsUseCase));
            }

            if (this._embeddingService && this._knowledgeBaseRepository) {
                tools.push(new SearchKnowledgeBaseTool(this._embeddingService, this._knowledgeBaseRepository));
            }

            const executionContext = { userId: input.userId };
            let responseContent = "I'm sorry, I'm having trouble accessing that information right now. Please try again later.";
            let toolCalls: any = undefined;

            try {
                const response = await this._agentAdapter.chat(input.message, history, tools, executionContext);
                responseContent = response.content || responseContent;
                toolCalls = response.toolCalls;
            } catch {
                responseContent = "I'm sorry, I'm having trouble accessing that information right now. Please try again later.";
            }

            await this._chatRepository.save({
                userId: input.userId,
                role: "model",
                content: responseContent,
                toolCalls: toolCalls ?? null,
            });

            return {
                message: responseContent,
                toolCalls,
            };
        } catch {
            return {
                message: "I'm sorry, I'm having trouble accessing that information right now. Please try again later.",
            };
        }
    }
}
