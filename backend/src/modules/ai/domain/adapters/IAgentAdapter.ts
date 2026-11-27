import { AiChatMessage } from "../entities/aiMessage.entity";
import { IAgentTool, ToolExecutionContext } from "./IAgentTool";

export interface AgentToolCallRecord {
    [key: string]: unknown;
    name: string;
    args: Record<string, unknown>;
    result?: unknown;
}

export interface AgentResponse {
    content: string;
    toolCalls?: AgentToolCallRecord[];
}

export interface IAgentAdapter {
    chat(userPrompt: string, history: AiChatMessage[], tools: IAgentTool[], context?: ToolExecutionContext): Promise<AgentResponse>;
}
