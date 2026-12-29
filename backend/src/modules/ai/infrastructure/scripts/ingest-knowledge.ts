import fs from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

import { GeminiEmbeddingAdapter } from "../adapters/geminiEmbedding.adapter";
import { PrismaKnowledgeBaseRepository } from "../repositories/prismaKnowledgeBase.repository";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export function chunkText(text: string, chunkSize: number = 500, overlap: number = 50): string[] {
    const cleanText = text.replace(/\r\n/g, INFRASTRUCTURE_CONSTANTS.AI.STR__5).trim();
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
            } else if (entry.isFile() && (entry.name.endsWith(INFRASTRUCTURE_CONSTANTS.AI.MD) || entry.name.endsWith(INFRASTRUCTURE_CONSTANTS.AI.TXT))) {
                files.push(fullPath);
            }
        }
        return files;
    }

    return [];
}

async function main(): Promise<void> {
    const defaultKnowledgePath = path.join(INFRASTRUCTURE_CONSTANTS.AI.SRC, INFRASTRUCTURE_CONSTANTS.AI.MODULES, INFRASTRUCTURE_CONSTANTS.AI.AI, INFRASTRUCTURE_CONSTANTS.AI.INFRASTRUCTURE, INFRASTRUCTURE_CONSTANTS.AI.ASSETS, INFRASTRUCTURE_CONSTANTS.AI.KNOWLEDGE);
    const fallbackKnowledgePath = path.join(INFRASTRUCTURE_CONSTANTS.AI.SRC, INFRASTRUCTURE_CONSTANTS.AI.MODULES, INFRASTRUCTURE_CONSTANTS.AI.AI, INFRASTRUCTURE_CONSTANTS.AI.KNOWLEDGE);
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
                console.error(INFRASTRUCTURE_CONSTANTS.AI.FAILED_TO_LOCATE_TARGET_FILES, err);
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
        const content = await fs.readFile(filePath, INFRASTRUCTURE_CONSTANTS.AI.UTF_8);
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

if (process.argv[1]?.includes(INFRASTRUCTURE_CONSTANTS.AI.INGEST_KNOWLEDGE)) {
    main();
}
