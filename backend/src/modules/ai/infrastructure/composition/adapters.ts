import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";
import { GeminiLlmAdapter } from "../adapters/geminiLlm.adapter";
import { GeminiAgentAdapter } from "../adapters/geminiAgent.adapter";
import { TriageIntentClassifier } from "../adapters/triageIntentClassifier.adapter";

export function createLlmAdapter(): ILlmAdapter {
    return new GeminiLlmAdapter();
}

export function createAgentAdapter(): IAgentAdapter {
    return new GeminiAgentAdapter();
}

export function createTriageIntentClassifier(): ITriageIntentClassifier {
    return new TriageIntentClassifier();
}
