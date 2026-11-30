export type FeatureValueType = "BOOLEAN" | "NUMERIC" | "TEXT";

export interface SubscriptionFeatureResponseDto {
    id: string;
    code: string;
    name: string;
    valueType: FeatureValueType;
    value: string;
    limitValue: number | null;
    description?: string;
}
