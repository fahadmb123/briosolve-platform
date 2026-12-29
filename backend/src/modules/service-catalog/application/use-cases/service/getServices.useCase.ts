import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { Service } from "../../../domain/entities/service.entity";
import { IServiceRepository } from "../../../domain/repositories/IServiceRepository";
import { GetServicesDto } from "../../dtos/category/response/get-service.dto";
import { ServiceResponseDto } from "../../dtos/service/response/service.dto";
import { getCatalogCache, setCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class GetServicesUseCase implements IUseCase<GetServicesDto, { services: ServiceResponseDto[], total: number }> {
    constructor(
        private readonly _serviceRepository: IServiceRepository
    ){}

    async execute(input: GetServicesDto): Promise<{ services: ServiceResponseDto[], total: number }> {
        const useCache = input.filter === APPLICATION_CONSTANTS.SERVICE_CATALOG.ACTIVE;
        const cacheKey = `catalog:services:${JSON.stringify(input)}`;
        if (useCache) {
            const cached = await getCatalogCache<{ services: ServiceResponseDto[], total: number }>(cacheKey);
            if (cached) return cached;
        }

        const result = await this._serviceRepository.get(input);
        if (useCache) {
            await setCatalogCache(cacheKey, result);
        }
        return result;
    }
}
