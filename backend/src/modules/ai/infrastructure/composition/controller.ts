import { AiController } from "../../presentation/controllers/ai.controller";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { ProcessChatMessageUseCase } from "../../application/use-cases/processChatMessage.useCase";
import { GetChatHistoryUseCase } from "../../application/use-cases/getChatHistory.useCase";

export function createAiController(
    compareQuotationsUC: CompareQuotationsUseCase,
    processChatMessageUC: ProcessChatMessageUseCase,
    getChatHistoryUC: GetChatHistoryUseCase
): AiController {
    return new AiController(compareQuotationsUC, processChatMessageUC, getChatHistoryUC);
}
