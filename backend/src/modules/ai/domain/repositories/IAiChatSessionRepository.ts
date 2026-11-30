import { BaseRepository } from "../../../../shared/base/repository/baseRepository";
import { AiChatSession } from "../entities/aiSession.entity";

export interface CreateAiChatSessionData {
    userId: string;
    title: string;
}

export interface IAiChatSessionRepository extends BaseRepository<AiChatSession | null> {
    create(data: CreateAiChatSessionData): Promise<AiChatSession>;
    findByUserId(userId: string): Promise<AiChatSession[]>;
    updateTitle(id: string, title: string): Promise<AiChatSession>;
    touch(id: string): Promise<void>;
    delete(id: string): Promise<void>;
}
