import { AiController } from "../../presentation/controllers/ai.controller";
import { CompareQuotationsUseCase } from "../../application/use-cases/insights/compareQuotations.useCase";
import { GetChatHistoryUseCase } from "../../application/use-cases/chat/getChatHistory.useCase";
import { CreateAiChatSessionUseCase } from "../../application/use-cases/chat/createAiChatSession.useCase";
import { GetUserAiChatSessionsUseCase } from "../../application/use-cases/chat/getUserAiChatSessions.useCase";
import { DeleteAiChatSessionUseCase } from "../../application/use-cases/chat/deleteAiChatSession.useCase";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { GetTopDemandedServicesInputDto } from "../../application/use-cases/insights/getTopDemandedServices.useCase";
import { GetTopDemandedServicesResponseDto } from "../../application/dtos/response/top-demanded-services.response.dto";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../../application/dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../application/dtos/response/chat-with-ai.response.dto";

export function createAiController(
    compareQuotationsUC: CompareQuotationsUseCase,
    chatUC: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>,
    getChatHistoryUC: GetChatHistoryUseCase,
    createSessionUC: CreateAiChatSessionUseCase,
    getUserSessionsUC: GetUserAiChatSessionsUseCase,
    deleteSessionUC: DeleteAiChatSessionUseCase,
    getTopProvidersUC: IUseCase<void, TopProvidersResponseDto>,
    getTopDemandedServicesUC: IUseCase<GetTopDemandedServicesInputDto, GetTopDemandedServicesResponseDto>
): AiController {
    return new AiController(
        compareQuotationsUC,
        chatUC,
        getChatHistoryUC,
        createSessionUC,
        getUserSessionsUC,
        deleteSessionUC,
        getTopProvidersUC,
        getTopDemandedServicesUC
    );
}
