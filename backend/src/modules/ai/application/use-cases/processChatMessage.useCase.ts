import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { ProcessChatMessageRequestDto } from "../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool } from "../../domain/adapters/IAgentTool";
import { CompareQuotationsUseCase } from "./compareQuotations.useCase";
import { CompareQuotationsTool } from "../tools/compare-quotations.tool";

export class ProcessChatMessageUseCase implements IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto> {
    constructor(
        private readonly _chatRepository: IAiChatRepository,
        private readonly _agentAdapter: IAgentAdapter,
        private readonly _compareQuotationsUseCase: CompareQuotationsUseCase
    ) {}

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        const cleanMessage = input.message?.trim();
        if (!cleanMessage) {
            throw new ApplicationError("INVALID_INPUT", "Message is required", "VALIDATION");
        }

        const history = await this._chatRepository.findLastMessagesByUserId(input.userId, 15);

        await this._chatRepository.save({
            userId: input.userId,
            role: "user",
            content: cleanMessage,
        });

        const tools: IAgentTool[] = [
            new CompareQuotationsTool(this._compareQuotationsUseCase, input.userId, input.serviceRequestId),
        ];

        const response = await this._agentAdapter.chat(cleanMessage, history, tools);
        const replyContent = response.content?.trim() || "I have processed your request, but could not generate a textual summary.";

        await this._chatRepository.save({
            userId: input.userId,
            role: "model",
            content: replyContent,
            toolCalls: response.toolCalls ?? null,
        });

        return {
            message: replyContent,
            toolCalls: response.toolCalls,
        };
    }
}
