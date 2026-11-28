import { AiController } from "../../presentation/controllers/ai.controller";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { GetChatHistoryUseCase } from "../../application/use-cases/getChatHistory.useCase";
import { CreateAiChatSessionUseCase } from "../../application/use-cases/createAiChatSession.useCase";
import { GetUserAiChatSessionsUseCase } from "../../application/use-cases/getUserAiChatSessions.useCase";
import { DeleteAiChatSessionUseCase } from "../../application/use-cases/deleteAiChatSession.useCase";
import { GetTopProvidersUseCase } from "../../application/use-cases/getTopProviders.useCase";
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
    getTopProvidersUC: GetTopProvidersUseCase
): AiController {
    return new AiController(
        compareQuotationsUC,
        chatUC,
        getChatHistoryUC,
        createSessionUC,
        getUserSessionsUC,
        deleteSessionUC,
        getTopProvidersUC
    );
}
