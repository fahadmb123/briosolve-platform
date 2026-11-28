export interface TopProviderItemDto {
    id: string;
    userId: string;
    name: string;
    businessName: string | null;
    avatar: string | null;
    categoryId: string;
    categoryName: string;
    averageRating: number;
    totalReviews: number;
    completedBookings: number;
    score: number;
    aiBadge: string;
    aiHighlight: string;
}

export interface TopProvidersCategoryGroupDto {
    categoryId: string;
    categoryName: string;
    providers: TopProviderItemDto[];
}

export interface TopProvidersResponseDto {
    lastCalculatedAt: string;
    allTopProviders: TopProviderItemDto[];
    byCategory: TopProvidersCategoryGroupDto[];
}
