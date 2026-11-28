import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { ProcessChatMessageRequestDto } from "../dtos/request/chat-with-ai.request.dto";
import { ProcessChatMessageResponseDto } from "../dtos/response/chat-with-ai.response.dto";
import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../domain/repositories/IAiChatSessionRepository";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { IAgentTool, ToolExecutionContext } from "../../domain/adapters/IAgentTool";

export class ProcessChatMessageUseCase implements IUseCase<ProcessChatMessageRequestDto, ProcessChatMessageResponseDto> {
    constructor(
        private readonly _chatRepository: IAiChatRepository,
        private readonly _sessionRepository: IAiChatSessionRepository,
        private readonly _agentAdapter: IAgentAdapter,
        private readonly _tools: IAgentTool[]
    ) {}

    async execute(input: ProcessChatMessageRequestDto): Promise<ProcessChatMessageResponseDto> {
        try {
            const history = await this._chatRepository.findLastMessagesByUserId(input.userId, 15, input.sessionId);

            await this._chatRepository.save({
                userId: input.userId,
                role: "user",
                content: input.message,
                sessionId: input.sessionId,
            });

            const executionContext: ToolExecutionContext = {
                userId: input.userId,
                serviceRequestId: input.serviceRequestId,
            };

            let responseContent = "I'm sorry, I'm having trouble accessing that information right now. Please try again later.";
            let toolCalls: any = undefined;

            try {
                const response = await this._agentAdapter.chat(input.message, history, this._tools, executionContext);
                responseContent = response.content || responseContent;
                toolCalls = response.toolCalls;
            } catch {
                responseContent = "I'm sorry, I'm having trouble accessing that information right now. Please try again later.";
            }

            await this._chatRepository.save({
                userId: input.userId,
                role: "model",
                content: responseContent,
                toolCalls: toolCalls ?? null,
                sessionId: input.sessionId,
            });

            if (input.sessionId) {
                await this._sessionRepository.touch(input.sessionId);
            }

            return {
                message: responseContent,
                sessionId: input.sessionId,
                toolCalls,
            };
        } catch {
            return {
                message: "I'm sorry, I'm having trouble accessing that information right now. Please try again later.",
                sessionId: input.sessionId,
            };
        }
    }
}
