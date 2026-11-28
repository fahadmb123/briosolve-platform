import { RawProviderCandidate } from "../entities/rawProviderCandidate";

export interface IFeaturedProvidersRepository {
    getRawProviderCandidates(): Promise<RawProviderCandidate[]>;
}

export { RawProviderCandidate };
