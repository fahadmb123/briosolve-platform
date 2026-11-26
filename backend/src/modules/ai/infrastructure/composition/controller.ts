import { AiController } from "../../presentation/controllers/ai.controller";
import { CompareQuotationsUseCase } from "../../application/use-cases/compareQuotations.useCase";
import { ProcessChatMessageUseCase } from "../../application/use-cases/processChatMessage.useCase";

export function createAiController(
    compareQuotationsUC: CompareQuotationsUseCase,
    processChatMessageUC: ProcessChatMessageUseCase
): AiController {
    return new AiController(compareQuotationsUC, processChatMessageUC);
}
