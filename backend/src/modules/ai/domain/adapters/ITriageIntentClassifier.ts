import { AiChatMessage } from "../entities/aiMessage.entity";

export type TriageIntent = "QUOTATION_COMPARISON" | "SUPPORT_TICKET" | "GENERAL_QUERY" | "UNSAFE_OR_MALICIOUS";

export interface TriageClassificationResult {
    intent: TriageIntent;
}

export interface ITriageIntentClassifier {
    classify(userPrompt: string, history?: AiChatMessage[]): Promise<TriageClassificationResult>;
}
