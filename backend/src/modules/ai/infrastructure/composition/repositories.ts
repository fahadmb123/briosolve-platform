import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { PrismaAiChatRepository } from "../repositories/prismaAiChat.repository";
import { PrismaKnowledgeBaseRepository } from "../repositories/prismaKnowledgeBase.repository";

export function createAiChatRepository(): IAiChatRepository {
    return new PrismaAiChatRepository();
}

export function createKnowledgeBaseRepository(): IKnowledgeBaseRepository {
    return new PrismaKnowledgeBaseRepository();
}
