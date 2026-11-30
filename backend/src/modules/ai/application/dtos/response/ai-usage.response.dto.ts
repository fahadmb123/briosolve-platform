export interface AiTokenUsageDto {
    tokensUsed: number;
    limitValue: number;
    tokensRemaining: number | null;
    percentUsed: number;
    requestsCount: number;
    tier: string;
    planName: string;
    periodEnd: string | null;
    lastTokens?: number;
}
