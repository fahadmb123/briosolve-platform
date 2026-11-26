import { AiController } from "../../presentation/controllers/ai.controller";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { GetChatHistoryUseCase } from "../../application/use-cases/getChatHistory.useCase";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../../application/dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../../application/dtos/response/chat-with-ai.response.dto";

export function createAiController(
    compareQuotationsUC: CompareQuotationsUseCase,
    chatUC: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>,
    getChatHistoryUC: GetChatHistoryUseCase
): AiController {
    return new AiController(compareQuotationsUC, chatUC, getChatHistoryUC);
}
