import { AgentToolCallRecord } from "../../../domain/adapters/IAgentAdapter";

export interface ChatMessageHistoryItemDto {
    id: string;
    role: "user" | "model";
    content: string;
    toolCalls?: AgentToolCallRecord[] | null;
    sessionId?: string;
    createdAt: Date;
}
