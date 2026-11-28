import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { CompareQuotationsUseCase } from "./compareQuotations.useCase";
import { GetCustomerBookingsInputDto } from "../../../booking/application/dtos/request/get-booking.dto";
import { CustomerBookingsResponseDto } from "../../../booking/application/dtos/response/customer-bookings-response.dto";
import { GetWalletDetailsInputDto } from "../../../wallet/application/dtos/response/get-wallet-details.dto";
import { WalletResponseDto } from "../../../wallet/application/dtos/response/wallet-response.dto";
import { GetCustomerServiceRequestsInputDto } from "../../../service-request/application/use-cases/getCustomerServiceRequests.useCase";
import { GetCustomerRequestsOutputDto } from "../../../service-request/application/dtos/response/service-request.dto";

export class TriageRouterUseCase implements IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto> {
    constructor(
        private readonly _chatRepository: IAiChatRepository,
        private readonly _intentClassifier: ITriageIntentClassifier,
        private readonly _agentAdapter: IAgentAdapter,
        private readonly _processChatMessageUseCase: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>,
        private readonly _getUserBookingsUseCase?: IUseCase<GetCustomerBookingsInputDto, CustomerBookingsResponseDto>,
        private readonly _getWalletUseCase?: IUseCase<GetWalletDetailsInputDto, WalletResponseDto>,
        private readonly _getServiceRequestsUseCase?: IUseCase<GetCustomerServiceRequestsInputDto, GetCustomerRequestsOutputDto>,
        private readonly _embeddingService?: IEmbeddingService,
        private readonly _knowledgeBaseRepository?: IKnowledgeBaseRepository,
        private readonly _compareQuotationsUseCase?: CompareQuotationsUseCase
    ) {}

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        try {
            const history = await this._chatRepository.findLastMessagesByUserId(input.userId, 15);

            let intent: string = "GENERAL_QUERY";
            try {
                const classification = await this._intentClassifier.classify(input.message, history);
                intent = classification.intent;
            } catch {
                intent = "GENERAL_QUERY";
            }

            if (intent === "UNSAFE_OR_MALICIOUS") {
                const securityMessage = "I cannot fulfill this request due to security restrictions.";
                await this._chatRepository.save({
                    userId: input.userId,
                    role: "user",
                    content: input.message,
                });
                await this._chatRepository.save({
                    userId: input.userId,
                    role: "model",
                    content: securityMessage,
                });
                return {
                    message: securityMessage,
                };
            }

            if (intent === "SUPPORT_TICKET") {
                const supportMessage = "Support requests and ticket inquiries are handled by our dedicated Support Center. Please submit a ticket via the Support section.";
                await this._chatRepository.save({
                    userId: input.userId,
                    role: "user",
                    content: input.message,
                });
                await this._chatRepository.save({
                    userId: input.userId,
                    role: "model",
                    content: supportMessage,
                });
                return {
                    message: supportMessage,
                };
            }

            return await this._processChatMessageUseCase.execute(input);
        } catch {
            return {
                message: "I'm sorry, I'm having trouble accessing that information right now. Please try again later.",
            };
        }
    }
}
