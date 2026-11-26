import { AiChatMessage } from "../entities/aiMessage.entity";

export interface CreateAiChatMessageData {
    userId: string;
    role: "user" | "model";
    content: string;
    toolCalls?: any;
}

export interface IAiChatRepository {
    save(data: CreateAiChatMessageData): Promise<AiChatMessage>;
    findLastMessagesByUserId(userId: string, limit?: number): Promise<AiChatMessage[]>;
}
