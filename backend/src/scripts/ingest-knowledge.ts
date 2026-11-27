import fs from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

import { GeminiEmbeddingAdapter } from "../modules/ai/infrastructure/adapters/geminiEmbedding.adapter";
import { PrismaKnowledgeBaseRepository } from "../modules/ai/infrastructure/repositories/prismaKnowledgeBase.repository";

export function chunkText(text: string, chunkSize: number = 500, overlap: number = 100): string[] {
    const cleanText = text.replace(/\r\n/g, "\n").trim();
    if (!cleanText) return [];

    if (cleanText.length <= chunkSize) {
        return [cleanText];
    }

    const chunks: string[] = [];
    let start = 0;
    const step = Math.max(1, chunkSize - overlap);

    while (start < cleanText.length) {
        const end = Math.min(start + chunkSize, cleanText.length);
        const chunk = cleanText.slice(start, end).trim();
        if (chunk.length > 0) {
            chunks.push(chunk);
        }
        if (end >= cleanText.length) break;
        start += step;
    }

    return chunks;
}

async function main(): Promise<void> {
    const filePathArg = process.argv[2];
    if (!filePathArg) {
        console.error("Usage: tsx src/scripts/ingest-knowledge.ts <path-to-text-file>");
        process.exit(1);
    }

    const resolvedPath = path.resolve(process.cwd(), filePathArg);
    let rawContent: string;
    try {
        rawContent = await fs.readFile(resolvedPath, "utf-8");
    } catch (err) {
        console.error(`Failed to read file at ${resolvedPath}:`, err);
        process.exit(1);
    }

    const chunks = chunkText(rawContent, 500, 100);
    if (chunks.length === 0) {
        console.log("No valid text content found in file.");
        process.exit(0);
    }

    console.log(`Extracted ${chunks.length} chunks from ${path.basename(resolvedPath)}. Ingesting into knowledge base...`);

    const embeddingService = new GeminiEmbeddingAdapter();
    const knowledgeBaseRepo = new PrismaKnowledgeBaseRepository();

    let successCount = 0;
    for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        try {
            const embedding = await embeddingService.generateEmbedding(chunk);
            await knowledgeBaseRepo.saveDocument(chunk, embedding);
            successCount++;
            console.log(`[${i + 1}/${chunks.length}] Ingested chunk (${chunk.length} characters)`);
        } catch (err) {
            console.error(`[${i + 1}/${chunks.length}] Failed to ingest chunk:`, err);
        }
    }

    console.log(`Completed. Successfully ingested ${successCount}/${chunks.length} chunks into knowledge base.`);
    process.exit(0);
}

if (process.argv[1]?.includes("ingest-knowledge")) {
    main();
}
