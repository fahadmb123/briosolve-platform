import { TopDemandedServiceItemDto } from "../../application/dtos/response/top-demanded-services.response.dto";

export interface ITopDemandedServicesRepository {
    getTopDemandedServices(providerUserId?: string, categoryId?: string, limit?: number): Promise<TopDemandedServiceItemDto[]>;
}
