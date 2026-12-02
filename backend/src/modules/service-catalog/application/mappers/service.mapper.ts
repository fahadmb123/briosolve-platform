import type { Prisma } from "@prisma/client";
import { Service } from "../../domain/entities/service.entity";
import { CategoryMapper, CategoryRecord } from "./category.mapper.";
import { AddServiceUseCaseInputDto } from "../dtos/service/request/add-service.dto";
import { StorageUtil } from "../../../../shared/utils/storage.util";

export type ServiceRecord = Prisma.ServiceGetPayload<{}>;

export class ServiceMapper {
    static toDomain(record: ServiceRecord): Service {
        const parseDate = (raw: unknown): Date =>
            typeof raw === "object" && raw !== null && "epochMilliseconds" in raw && (raw as { epochMilliseconds?: bigint | number }).epochMilliseconds
                ? new Date(Number((raw as { epochMilliseconds: bigint | number }).epochMilliseconds))
                : new Date(raw as string | number | Date);

        return new Service(
            record.id,
            record.category_id,
            record.name,
            record.description ?? null,
            StorageUtil.getPublicUrl(record.image),
            record.status,
            parseDate(record.created_at),
            parseDate(record.updated_at),
            record.category ? CategoryMapper.toDomain(record.category as CategoryRecord) : undefined,
            record.questions ? (record.questions as unknown as Service["questions"]) : null
        );
    }

    static toPersistence(input: AddServiceUseCaseInputDto) {
        return {
            name: input.name.toLowerCase(),
            category_id: input.category_id,
            description: input.description,
            status: input.status,
            image: input.image,
            questions: input.questions ? (input.questions as never) : null
        };
    }
}
