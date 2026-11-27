import { AgentToolCallRecord } from "../../../domain/adapters/IAgentAdapter";

export interface ChatMessageHistoryItemDto {
    id: string;
    role: "user" | "model";
    content: string;
    toolCalls?: AgentToolCallRecord[] | null;
    createdAt: Date;
}
