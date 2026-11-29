export interface TopDemandedServiceItemDto {
    serviceId: string;
    serviceName: string;
    categoryId: string;
    categoryName: string;
    description: string | null;
    requestCount: number;
    completedCount: number;
    averagePrice: number;
    demandLevel: "VERY_HIGH" | "HIGH" | "MODERATE";
    demandScore: number;
    isOfferedByProvider: boolean;
    alreadyOffered?: boolean;
    recommendationReason: string;
}

export interface GetTopDemandedServicesResponseDto {
    categoryName?: string;
    totalAnalyzed: number;
    services: TopDemandedServiceItemDto[];
}
