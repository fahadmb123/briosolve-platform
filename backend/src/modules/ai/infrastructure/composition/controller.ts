import { AiController } from "../../presentation/controllers/ai.controller";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { GetChatHistoryUseCase } from "../../application/use-cases/getChatHistory.useCase";
import { CreateAiChatSessionUseCase } from "../../application/use-cases/createAiChatSession.useCase";
import { GetUserAiChatSessionsUseCase } from "../../application/use-cases/getUserAiChatSessions.useCase";
import { DeleteAiChatSessionUseCase } from "../../application/use-cases/deleteAiChatSession.useCase";
import { TopProvidersResponseDto } from "../../application/dtos/response/top-providers.response.dto";
import { GetTopDemandedServicesInputDto } from "../../application/use-cases/getTopDemandedServices.useCase";
import { GetTopDemandedServicesResponseDto } from "../../application/dtos/response/top-demanded-services.response.dto";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../../application/dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../application/dtos/response/chat-with-ai.response.dto";
import { GetAiUsageInputDto } from "../../application/use-cases/getAiUsage.useCase";
import { AiTokenUsageDto } from "../../application/dtos/response/ai-usage.response.dto";

export function createAiController(
    compareQuotationsUC: CompareQuotationsUseCase,
    chatUC: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>,
    getChatHistoryUC: GetChatHistoryUseCase,
    createSessionUC: CreateAiChatSessionUseCase,
    getUserSessionsUC: GetUserAiChatSessionsUseCase,
    deleteSessionUC: DeleteAiChatSessionUseCase,
    getTopProvidersUC: IUseCase<void, TopProvidersResponseDto>,
    getTopDemandedServicesUC: IUseCase<GetTopDemandedServicesInputDto, GetTopDemandedServicesResponseDto>,
    getAiUsageUC?: IUseCase<GetAiUsageInputDto, AiTokenUsageDto>
): AiController {
    return new AiController(
        compareQuotationsUC,
        chatUC,
        getChatHistoryUC,
        createSessionUC,
        getUserSessionsUC,
        deleteSessionUC,
        getTopProvidersUC,
        getTopDemandedServicesUC,
        getAiUsageUC
    );
}
