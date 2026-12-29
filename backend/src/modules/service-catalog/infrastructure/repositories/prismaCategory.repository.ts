import { Varchar } from "@prisma/orm-postgres/target/codec-types";
import { db } from "../../../../shared/database/client";
import { Category } from "../../domain/entities/category.entity";
import { ICategoryRepository } from "../../domain/repositories/ICategoryRepository";
import { CategoryMapper, CategoryRecord } from "../../application/mappers/category.mapper.";
import { GetCategoriesDto } from "../../application/dtos/category/response/get-categories.dto";
import { AddCategoryUseCaseInputDto } from "../../application/dtos/category/request/add-category.dto";
import { UpdateCategoryUseCaseDto } from "../../application/dtos/category/request/update-category.dto";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";




export class CategoryRepository implements ICategoryRepository{
    async findById(id: string): Promise<Category | null> {
        const category = await db.orm.public.categories
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_CATALOG.SERVICES)
            .where({ id })
            .first()
        if (!category) return null
        return CategoryMapper.toDomain(category as CategoryRecord)
    }

    async findByName(name:string):Promise<Category | null> {
        const trimmed = name.trim().toLowerCase();
        let category = await db.orm.public.categories
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_CATALOG.SERVICES)
            .where({ name: trimmed as Varchar<100> })
            .first();
        if (!category) {
            category = await db.orm.public.categories
                .include(INFRASTRUCTURE_CONSTANTS.SERVICE_CATALOG.SERVICES)
                .where((c) => c.name.ilike(trimmed))
                .first();
        }
        if (!category) return null;
        return CategoryMapper.toDomain(category as CategoryRecord);
    }

    async get(input: GetCategoriesDto):Promise<{categories:Category[], total: number}> {
        const { page, search, limit, filter } = input;
        const skip = (page - 1) * limit;

        let query = db.orm.public.categories;

        if (search) {
            query = query.where((category) => category.name.ilike(`${search}%`));
        }
        if (filter) {
            query = query.where((category) => category.status.eq(filter as never));
        }

        const categories = await query
            .include(INFRASTRUCTURE_CONSTANTS.SERVICE_CATALOG.SERVICES)
            .orderBy((category) => category.updated_at.desc())
            .offset(skip)
            .limit(limit)
            .all();
            
        const totalResult = await query.aggregate((agg) => ({ total: agg.count() }));

        return {
            categories: categories.map(category => CategoryMapper.toDomain(category as CategoryRecord)),
            total: totalResult.total
        }
    }

    async add(input:AddCategoryUseCaseInputDto):Promise<Category | null> {
        const category = await db.orm.public.categories
            .create(CategoryMapper.toPersistence(input) as never)
        if (!category) return null
        return CategoryMapper.toDomain(category as CategoryRecord)
    }

    async update(data:UpdateCategoryUseCaseDto):Promise<Category | null> {
        await db.orm.public.categories
            .where({id:data.id})
            .update(data.input as never)
            
        return await this.findById(data.id)
    }

    async delete(id: string): Promise<boolean> {
        await db.orm.public.categories
            .where({ id })
            .delete();
        return true;
    }
}