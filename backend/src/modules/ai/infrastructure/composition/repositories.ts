import { IAiChatRepository } from "../../domain/repositories/IAiChatRepository";
import { IAiChatSessionRepository } from "../../domain/repositories/IAiChatSessionRepository";
import { IKnowledgeBaseRepository } from "../../domain/repositories/IKnowledgeBaseRepository";
import { IFeaturedProvidersRepository } from "../../domain/repositories/IFeaturedProvidersRepository";
import { ITopProvidersCacheRepository } from "../../domain/repositories/ITopProvidersCacheRepository";
import { ITopDemandedServicesRepository } from "../../domain/repositories/ITopDemandedServicesRepository";
import { PrismaAiChatRepository } from "../repositories/prismaAiChat.repository";
import { PrismaAiChatSessionRepository } from "../repositories/prismaAiChatSession.repository";
import { PrismaKnowledgeBaseRepository } from "../repositories/prismaKnowledgeBase.repository";
import { PrismaFeaturedProvidersRepository } from "../repositories/prismaFeaturedProviders.repository";
import { RedisTopProvidersCacheRepository } from "../repositories/redisTopProvidersCache.repository";
import { PrismaTopDemandedServicesRepository } from "../repositories/prismaTopDemandedServices.repository";

export function createAiChatRepository(): IAiChatRepository {
    return new PrismaAiChatRepository();
}

export function createAiChatSessionRepository(): IAiChatSessionRepository {
    return new PrismaAiChatSessionRepository();
}

export function createKnowledgeBaseRepository(): IKnowledgeBaseRepository {
    return new PrismaKnowledgeBaseRepository();
}

export function createFeaturedProvidersRepository(): IFeaturedProvidersRepository {
    return new PrismaFeaturedProvidersRepository();
}

export function createTopProvidersCacheRepository(): ITopProvidersCacheRepository {
    return new RedisTopProvidersCacheRepository();
}

export function createTopDemandedServicesRepository(): ITopDemandedServicesRepository {
    return new PrismaTopDemandedServicesRepository();
}
