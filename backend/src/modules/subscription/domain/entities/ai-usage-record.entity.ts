export class AiUsageRecord {
    constructor(
        public readonly id: string,
        public readonly user_id: string,
        public readonly subscription_id: string | null,
        public readonly feature_code: string,
        public readonly tokens_used: number,
        public readonly requests_count: number,
        public readonly period_start: Date,
        public readonly period_end: Date,
        public readonly created_at: Date,
        public readonly updated_at: Date
    ) {}
}
