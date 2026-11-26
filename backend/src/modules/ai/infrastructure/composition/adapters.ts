import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { ITriageIntentClassifier } from "../../domain/adapters/ITriageIntentClassifier";
import { GroqLlmAdapter } from "../adapters/groqLlm.adapter";
import { GroqAgentAdapter } from "../adapters/groqAgent.adapter";
import { GroqIntentClassifier } from "../adapters/groqIntentClassifier.adapter";

export function createLlmAdapter(): ILlmAdapter {
    return new GroqLlmAdapter();
}

export function createAgentAdapter(): IAgentAdapter {
    return new GroqAgentAdapter();
}

export function createTriageIntentClassifier(): ITriageIntentClassifier {
    return new GroqIntentClassifier();
}
