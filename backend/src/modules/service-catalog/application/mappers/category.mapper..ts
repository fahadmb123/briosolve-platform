import type { Prisma } from "@prisma/client";
import { Category } from "../../domain/entities/category.entity";
import { ServiceMapper } from "./service.mapper";
import { AddCategoryUseCaseInputDto } from "../dtos/category/request/add-category.dto";
import { StorageUtil } from "../../../../shared/utils/storage.util";

export type CategoryRecord = Prisma.CategoryGetPayload<{}>;

export class CategoryMapper {
    static toDomain(record: CategoryRecord): Category {
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const updatedAtRaw = record.updated_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        return new Category(
            record.id,
            record.name,
            record.description ?? null,
            record.status,
            StorageUtil.getPublicUrl(record.image),
            (typeof createdAtRaw === "object" && createdAtRaw !== null && "epochMilliseconds" in createdAtRaw && createdAtRaw.epochMilliseconds) ? new Date(Number(createdAtRaw.epochMilliseconds)) : new Date(createdAtRaw as string | number | Date),
            (typeof updatedAtRaw === "object" && updatedAtRaw !== null && "epochMilliseconds" in updatedAtRaw && updatedAtRaw.epochMilliseconds) ? new Date(Number(updatedAtRaw.epochMilliseconds)) : new Date(updatedAtRaw as string | number | Date),
            record.services ? record.services.map((s: Parameters<typeof ServiceMapper.toDomain>[0]) => ServiceMapper.toDomain(s)) : undefined
        );
    }

    static toPersistence(input: AddCategoryUseCaseInputDto) {
        return {
            name: input.name.toLowerCase(),
            description: input.description,
            status: input.status,
            image: input.image
        };
    }
}
