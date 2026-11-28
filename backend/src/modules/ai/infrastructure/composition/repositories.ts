import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../domain/repositories/IAiChatSessionRepository";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { PrismaAiChatRepository } from "../repositories/prismaAiChat.repository";
import { PrismaAiChatSessionRepository } from "../repositories/prismaAiChatSession.repository";
import { PrismaKnowledgeBaseRepository } from "../repositories/prismaKnowledgeBase.repository";

export function createAiChatRepository(): IAiChatRepository {
    return new PrismaAiChatRepository();
}

export function createAiChatSessionRepository(): IAiChatSessionRepository {
    return new PrismaAiChatSessionRepository();
}

export function createKnowledgeBaseRepository(): IKnowledgeBaseRepository {
    return new PrismaKnowledgeBaseRepository();
}
