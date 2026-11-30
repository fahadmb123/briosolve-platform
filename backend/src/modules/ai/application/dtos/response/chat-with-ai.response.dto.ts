import { AgentToolCallRecord } from "../../domain/adapters/IAgentAdapter";
import { AiTokenUsageDto } from "./ai-usage.response.dto";

export interface ProcessChatMessageResponseDto {
    message: string;
    sessionId?: string;
    toolCalls?: AgentToolCallRecord[];
    usage?: AiTokenUsageDto;
}
