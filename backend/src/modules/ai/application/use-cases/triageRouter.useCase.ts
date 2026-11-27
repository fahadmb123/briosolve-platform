import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { SearchKnowledgeBaseTool } from "../tools/search-knowledge-base.tool";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { buildGeneralChatPrompt } from "../prompts";

export class TriageRouterUseCase implements IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto> {
    constructor(
        private readonly _chatRepository: IAiChatRepository,
        private readonly _intentClassifier: ITriageIntentClassifier,
        private readonly _agentAdapter: IAgentAdapter,
        private readonly _processChatMessageUseCase: IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto>,
        private readonly _embeddingService?: IEmbeddingService,
        private readonly _knowledgeBaseRepository?: IKnowledgeBaseRepository
    ) {}

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        const history = await this._chatRepository.findLastMessagesByUserId(input.userId, 15);

        const { intent } = await this._intentClassifier.classify(input.message, history);

        if (intent === "UNSAFE_OR_MALICIOUS") {
            throw new ApplicationError(
                "SECURITY_VIOLATION",
                "Your request cannot be processed for security reasons. Please ensure your query adheres to platform guidelines.",
                "AUTHORIZATION"
            );
        }

        if (intent === "QUOTATION_COMPARISON") {
            return await this._processChatMessageUseCase.execute(input);
        }

        if (intent === "SUPPORT_TICKET") {
            throw new ApplicationError(
                "SUPPORT_TICKET_ROUTED",
                "Support requests and ticket inquiries are handled by our dedicated Support Center. Please submit a ticket via the Support section.",
                "VALIDATION"
            );
        }

        await this._chatRepository.save({
            userId: input.userId,
            role: "user",
            content: input.message,
        });

        const generalPrompt = buildGeneralChatPrompt(input.message);

        const tools: IAgentTool[] = [];
        if (this._embeddingService && this._knowledgeBaseRepository) {
            tools.push(new SearchKnowledgeBaseTool(this._embeddingService, this._knowledgeBaseRepository));
        }

        const executionContext = { userId: input.userId };
        const response = await this._agentAdapter.chat(generalPrompt, history, tools, executionContext);

        await this._chatRepository.save({
            userId: input.userId,
            role: "model",
            content: response.content,
            toolCalls: response.toolCalls ?? null,
        });

        return {
            message: response.content,
            toolCalls: response.toolCalls,
        };
    }
}
