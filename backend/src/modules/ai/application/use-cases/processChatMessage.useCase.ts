import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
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
    ) { }

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        const history = await this._chatRepository.findLastMessagesByUserId(input.userId, 15);

        await this._chatRepository.save({
            userId: input.userId,
            role: "user",
            content: input.message,
        });

        const tools: IAgentTool[] = [
            new CompareQuotationsTool(this._compareQuotationsUseCase, input.userId, input.serviceRequestId),
        ];

        const response = await this._agentAdapter.chat(input.message, history, tools);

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
