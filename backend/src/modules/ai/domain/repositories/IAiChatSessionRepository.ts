import { AiChatSession } from "../entities/aiSession.entity";

export interface CreateAiChatSessionData {
    userId: string;
    title: string;
}

export interface IAiChatSessionRepository {
    create(data: CreateAiChatSessionData): Promise<AiChatSession>;
    findById(id: string): Promise<AiChatSession | null>;
    findByUserId(userId: string): Promise<AiChatSession[]>;
    updateTitle(id: string, title: string): Promise<AiChatSession>;
    touch(id: string): Promise<void>;
    delete(id: string): Promise<void>;
}
