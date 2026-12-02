import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ITopDemandedServicesRepository } from "../../../domain/repositories/ITopDemandedServicesRepository";
import { GetTopDemandedServicesResponseDto, TopDemandedServiceItemDto } from "../../dtos/response/top-demanded-services.response.dto";

export interface GetTopDemandedServicesInputDto {
    userId?: string;
    categoryId?: string;
    limit?: number;
}

export class GetTopDemandedServicesUseCase implements IUseCase<GetTopDemandedServicesInputDto, GetTopDemandedServicesResponseDto> {
    constructor(private readonly _repository: ITopDemandedServicesRepository) {}

    async execute(input: GetTopDemandedServicesInputDto = {}): Promise<GetTopDemandedServicesResponseDto> {
        const limit = input.limit && input.limit > 0 ? input.limit : 10;
        const services: TopDemandedServiceItemDto[] = await this._repository.getTopDemandedServices(
            input.userId,
            input.categoryId,
            limit
        );

        const categoryName = input.categoryId && services.length > 0 ? services[0].categoryName : undefined;

        return {
            categoryName,
            totalAnalyzed: services.length,
            services
        };
    }
}
