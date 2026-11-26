import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { PrismaAiChatRepository } from "../repositories/prismaAiChat.repository";

export function createAiChatRepository(): IAiChatRepository {
    return new PrismaAiChatRepository();
}
