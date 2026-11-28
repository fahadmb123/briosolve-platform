export interface RawProviderCandidate {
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
}

export interface IFeaturedProvidersRepository {
    getRawProviderCandidates(): Promise<RawProviderCandidate[]>;
}
