import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { IAgentAdapter } from "../../domain/adapters/IAgentAdapter";
import { GeminiLlmAdapter } from "../adapters/geminiLlm.adapter";
import { GeminiAgentAdapter } from "../adapters/geminiAgent.adapter";

export function createLlmAdapter(): ILlmAdapter {
    return new GeminiLlmAdapter();
}

export function createAgentAdapter(): IAgentAdapter {
    return new GeminiAgentAdapter();
}
