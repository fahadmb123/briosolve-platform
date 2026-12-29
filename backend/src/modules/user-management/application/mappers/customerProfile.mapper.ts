import type { Prisma } from "@prisma/client";
import { Temporal } from "@js-temporal/polyfill";
import { CustomerProfile } from "../../domain/entities/customerProfile.entity";
import { UpdateCustomerProfileInputDataDto } from "../dtos/request/customer/update-customer-profile.dto";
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
            (typeof updatedAtRaw === "object" && updatedAtRaw !== null && "epochMilliseconds" in updatedAtRaw && updatedAtRaw.epochMilliseconds) ? new Date(Number(updatedAtRaw.epochMilliseconds)) : new Date(updatedAtRaw as string | number | Date),
        );
    }

    static toPersistence(userId: string, data?: UpdateCustomerProfileInputDataDto | string) {
        const aboutStr = typeof data === "string" ? data : (data?.about ?? APPLICATION_CONSTANTS.USER_MANAGEMENT.EMPTY);
        const imageStr = typeof data === "object" && data !== null ? (data.profile_image ?? null) : null;
        return {
            user_id: userId as never,
            about: aboutStr as never,
            profile_image: (imageStr ?? null) as never,
            created_at: Temporal.Now.instant(),
            updated_at: Temporal.Now.instant()
        };
    }
}
