import fs from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

import { GeminiEmbeddingAdapter } from "../modules/ai/infrastructure/adapters/geminiEmbedding.adapter";
import { PrismaKnowledgeBaseRepository } from "../modules/ai/infrastructure/repositories/prismaKnowledgeBase.repository";

export function chunkText(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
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

async function collectFiles(targetPath: string): Promise<string[]> {
    const stat = await fs.stat(targetPath);
    if (stat.isFile()) {
        return [targetPath];
    }

    if (stat.isDirectory()) {
        const entries = await fs.readdir(targetPath, { withFileTypes: true });
        const files: string[] = [];
        for (const entry of entries) {
            const fullPath = path.join(targetPath, entry.name);
            if (entry.isDirectory()) {
                const subFiles = await collectFiles(fullPath);
                files.push(...subFiles);
            } else if (entry.isFile() && (entry.name.endsWith(".md") || entry.name.endsWith(".txt"))) {
                files.push(fullPath);
            }
        }
        return files;
    }

    return [];
}

async function main(): Promise<void> {
    const defaultKnowledgePath = path.join("src", "modules", "ai", "infrastructure", "assets", "knowledge");
    const fallbackKnowledgePath = path.join("src", "modules", "ai", "knowledge");
    let inputArg = process.argv[2];
    if (!inputArg) {
        inputArg = defaultKnowledgePath;
    }
    let resolvedPath = path.resolve(process.cwd(), inputArg);
    let targetFiles: string[] = [];
    try {
        targetFiles = await collectFiles(resolvedPath);
    } catch {
        if (!process.argv[2]) {
            resolvedPath = path.resolve(process.cwd(), fallbackKnowledgePath);
            try {
                targetFiles = await collectFiles(resolvedPath);
            } catch (err) {
                console.error(`Failed to locate target files:`, err);
                process.exit(1);
            }
        } else {
            console.error(`Failed to locate target files at ${resolvedPath}`);
            process.exit(1);
        }
    }

    if (targetFiles.length === 0) {
        console.log(`No .md or .txt files found at ${resolvedPath}.`);
        process.exit(0);
    }

    console.log(`Found ${targetFiles.length} file(s) for ingestion.`);

    const embeddingService = new GeminiEmbeddingAdapter();
    const knowledgeBaseRepo = new PrismaKnowledgeBaseRepository();

    let totalChunks = 0;
    let successCount = 0;

    for (const filePath of targetFiles) {
        const fileName = path.basename(filePath);
        console.log(`Reading ${fileName}...`);
        const content = await fs.readFile(filePath, "utf-8");
        const chunks = chunkText(content, 500, 50);
        totalChunks += chunks.length;

        for (let i = 0; i < chunks.length; i++) {
            const chunk = chunks[i];
            try {
                const embedding = await embeddingService.generateEmbedding(chunk);
                await knowledgeBaseRepo.saveDocument(chunk, embedding);
                successCount++;
                console.log(`[${fileName}] Ingested chunk ${i + 1}/${chunks.length}`);
            } catch (err) {
                console.error(`[${fileName}] Failed to ingest chunk ${i + 1}/${chunks.length}:`, err);
            }
        }
    }

    console.log(`Completed. Successfully ingested ${successCount}/${totalChunks} chunks into knowledge base.`);
    process.exit(0);
}

if (process.argv[1]?.includes("ingest-knowledge")) {
    main();
}
