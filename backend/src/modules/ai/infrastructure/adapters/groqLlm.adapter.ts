import Groq from "groq-sdk";
import { ILlmAdapter } from "../../domain/adapters/ILlmAdapter";
import { ApplicationError } from "../../../../shared/errors/applicationError";
import { envConfig } from "../../../../shared/config/env.config";

export class GroqLlmAdapter implements ILlmAdapter {
    private readonly _client: Groq;
    private readonly _model: string;

    constructor(apiKey?: string, model?: string) {
        const key = apiKey || envConfig.GROQ_API_KEY || process.env.GROQ_API_KEY;
        if (!key) {
            throw new ApplicationError("MISSING_AI_CONFIG", "Groq API key is not configured", "INTERNAL");
        }
        this._client = new Groq({ apiKey: key });
        this._model = model || envConfig.GROQ_MODEL || process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    }

    private _cleanJsonText(raw: string): string {
        let text = raw.trim();
        if (text.startsWith("```")) {
            text = text.replace(new RegExp("^```(?:json)?[\\s\\r\\n]*", "i"), "").replace(new RegExp("[\\s\\r\\n]*```$"), "").trim();
        }
        return text;
    }

    async generateJsonResponse<T>(systemPrompt: string, userPrompt: string): Promise<T> {
        try {
            const response = await this._client.chat.completions.create({
                model: this._model,
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt },
                ],
                response_format: { type: "json_object" },
            });

            const content = response.choices?.[0]?.message?.content;
            if (!content) {
                throw new ApplicationError("AI_EMPTY_RESPONSE", "The AI model returned an empty response", "INTERNAL");
            }

            const cleaned = this._cleanJsonText(content);
            return JSON.parse(cleaned) as T;
        } catch (error) {
            if (error instanceof ApplicationError) {
                throw error;
            }

            const rawMsg = error instanceof Error ? error.message : "AI generation failed";
            throw new ApplicationError("AI_GENERATION_FAILED", rawMsg, "INTERNAL");
        }
    }
}
