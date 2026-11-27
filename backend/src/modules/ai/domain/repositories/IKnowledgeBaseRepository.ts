export interface IKnowledgeBaseRepository {
    searchSimilar(queryVector: number[], limit: number): Promise<string[]>;
    saveDocument(content: string, embedding: number[]): Promise<void>;
}
