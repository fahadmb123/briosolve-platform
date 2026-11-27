import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";
import { IEmbeddingService } from "../../domain/services/IEmbeddingService";
import { GroqLlmAdapter } from "../adapters/groqLlm.adapter";
import { GroqAgentAdapter } from "../adapters/groqAgent.adapter";
import { GroqIntentClassifier } from "../adapters/groqIntentClassifier.adapter";
import { GeminiEmbeddingAdapter } from "../adapters/geminiEmbedding.adapter";

export function createLlmAdapter(): ILlmAdapter {
    return new GroqLlmAdapter();
}

export function createAgentAdapter(): IAgentAdapter {
    return new GroqAgentAdapter();
}

export function createTriageIntentClassifier(): ITriageIntentClassifier {
    return new GroqIntentClassifier();
}

export function createEmbeddingService(): IEmbeddingService {
    return new GeminiEmbeddingAdapter();
}
