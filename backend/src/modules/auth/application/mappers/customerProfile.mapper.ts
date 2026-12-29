import type { Prisma } from "@prisma/client";
import { CustomerProfile } from "../../domain/entities/customerProfile.entity";
import { StorageUtil } from "../../../../shared/utils/storage.util";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type CustomerProfileRecord = Prisma.CustomerProfileGetPayload<{}>;

export class CustomerProfileMapper {
    static toDomain(record: CustomerProfileRecord): CustomerProfile {
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const updatedAtRaw = record.updated_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        return new CustomerProfile(
            record.id,
            record.user_id,
            (record as { current_address_id?: string | null }).current_address_id ?? null,
            StorageUtil.getPublicUrl(record.profile_image),
            record.about,
            (typeof createdAtRaw === "object" && createdAtRaw !== null && "epochMilliseconds" in createdAtRaw && createdAtRaw.epochMilliseconds) ? new Date(Number(createdAtRaw.epochMilliseconds)) : new Date(createdAtRaw as string | number | Date),
            (typeof updatedAtRaw === "object" && updatedAtRaw !== null && "epochMilliseconds" in updatedAtRaw && updatedAtRaw.epochMilliseconds) ? new Date(Number(updatedAtRaw.epochMilliseconds)) : new Date(updatedAtRaw as string | number | Date)
        );
    }

    static toPersistence(userId: string, about: string = APPLICATION_CONSTANTS.AUTH.EMPTY) {
        return {
            user_id: userId as never,
            about: about as never
        };
    }
}
