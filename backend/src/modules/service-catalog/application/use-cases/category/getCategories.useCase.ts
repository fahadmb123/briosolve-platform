import { ApplicationError } from "../../../../../shared/errors/applicationError";
import { Category } from "../../../domain/entities/category.entity";
import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { ICategoryRepository } from "../../../domain/repositories/ICategoryRepository";
import { GetCategoriesDto } from "../../dtos/category/response/get-categories.dto";
import { CategoryResponseDto } from "../../dtos/category/response/category.dto";
import { getCatalogCache, setCatalogCache } from "../../../infrastructure/cache/serviceCatalogCache";

export class GetCategoriesUseCase implements IUseCase<GetCategoriesDto,{categories:CategoryResponseDto[], total: number, totalPages: number}>{
    constructor(
        private readonly _categoryRepository : ICategoryRepository
    ){}
    async execute(input: GetCategoriesDto): Promise<{categories:CategoryResponseDto[], total: number, totalPages: number}> {
        const useCache = input.filter === "ACTIVE";
        const cacheKey = `catalog:categories:${JSON.stringify(input)}`;
        if (useCache) {
            const cached = await getCatalogCache<{categories:CategoryResponseDto[], total: number, totalPages: number}>(cacheKey);
            if (cached) return cached;
        }

        const response = await this._categoryRepository.get(input)

        if (!response.categories) throw new ApplicationError("FAILED","failed","INTERNAL")
            
        const totalPages = Math.ceil(response.total / input.limit);
        const result = {
            categories: response.categories,
            total: response.total,
            totalPages
        };
        if (useCache) {
            await setCatalogCache(cacheKey, result);
        }
        return result;
    }
}