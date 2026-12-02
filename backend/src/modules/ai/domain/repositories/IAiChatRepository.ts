import type { AgentToolCallRecord } from "../adapters/IAgentAdapter";
import { AiChatMessage } from "../entities/aiMessage.entity";

export interface CreateAiChatMessageData {
    userId: string;
    role: "user" | "model";
    content: string;
    toolCalls?: AgentToolCallRecord[] | null;
    sessionId?: string;
}

export interface IAiChatRepository {
    save(data: CreateAiChatMessageData): Promise<AiChatMessage>;
    findLastMessagesByUserId(userId: string, limit?: number, sessionId?: string, before?: string, offset?: number): Promise<AiChatMessage[]>;
}
