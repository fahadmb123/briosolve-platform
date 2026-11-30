export interface UpdatePlanFeatureItemDto {
    code: string;
    value: string;
    limitValue?: number | null;
}

export interface UpdateSubscriptionPlanInputDto {
    name: string;
    price: number;
    description: string;
    isActive: boolean;
    features: UpdatePlanFeatureItemDto[];
}

export interface UpdateSubscriptionPlanUseCaseDto {
    id: string;
    input: UpdateSubscriptionPlanInputDto;
}
