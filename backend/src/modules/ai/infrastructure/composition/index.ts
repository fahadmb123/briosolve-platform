import { Router } from "express";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetRequestQuotationsInputDto } from "../../../quotation-submission/application/dtos/request/get-request-quotations.dto";
import { RequestQuotationsResponseDto } from "../../../quotation-submission/application/dtos/response/request-quotations-response.dto";
import { createCompareQuotationsUseCase, createProcessChatMessageUseCase } from "./useCases";
import { createAiController } from "./controller";
import { buildAiRoute } from "../../presentation/routes/ai.routes";

export function createAiRoutes(
    getRequestQuotationsUseCase: IUseCase<GetRequestQuotationsInputDto, RequestQuotationsResponseDto>
): Router {
    const compareQuotationsUC = createCompareQuotationsUseCase(getRequestQuotationsUseCase);
    const processChatMessageUC = createProcessChatMessageUseCase(compareQuotationsUC);
    const aiController = createAiController(compareQuotationsUC, processChatMessageUC);
    return buildAiRoute({ ai: aiController });
}

export * from "./adapters";
export * from "./useCases";
export * from "./controller";
export * from "./repositories";
