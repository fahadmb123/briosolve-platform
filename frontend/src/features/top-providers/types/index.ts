export interface TopProviderItem {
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

export interface TopProvidersCategoryGroup {
    categoryId: string;
    categoryName: string;
    providers: TopProviderItem[];
}

export interface TopProvidersResponse {
    lastCalculatedAt: string;
    allTopProviders: TopProviderItem[];
    byCategory: TopProvidersCategoryGroup[];
}
