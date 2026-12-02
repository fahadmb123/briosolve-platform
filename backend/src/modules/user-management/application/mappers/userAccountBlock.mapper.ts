import { Varchar } from "@prisma/orm-postgres/target/codec-types";
import type { Prisma } from "@prisma/client";
import { UserAccountBlock } from "../../domain/entities/userAccountBlock.entity";
import { CreateUserAccountBlockInput } from "../../domain/repositories/IUserAccountBlockRepository";

export type UserAccountBlockRecord = Prisma.UserAccountBlockGetPayload<{}>;

export class UserAccountBlockMapper {
    static toDomain(record: UserAccountBlockRecord): UserAccountBlock {
        const blockedAtRaw = record.blocked_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const unblockedAtRaw = record.unblocked_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const updatedAtRaw = record.updated_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        return new UserAccountBlock(
            record.id,
            record.user_id,
            record.blocked_by,
            record.reason,
            (typeof blockedAtRaw === "object" && blockedAtRaw !== null && "epochMilliseconds" in blockedAtRaw && blockedAtRaw.epochMilliseconds) ? new Date(Number(blockedAtRaw.epochMilliseconds)) : new Date(blockedAtRaw as string | number | Date),
            unblockedAtRaw ? ((typeof unblockedAtRaw === "object" && unblockedAtRaw !== null && "epochMilliseconds" in unblockedAtRaw && unblockedAtRaw.epochMilliseconds) ? new Date(Number(unblockedAtRaw.epochMilliseconds)) : new Date(unblockedAtRaw as string | number | Date)) : null,
            (typeof createdAtRaw === "object" && createdAtRaw !== null && "epochMilliseconds" in createdAtRaw && createdAtRaw.epochMilliseconds) ? new Date(Number(createdAtRaw.epochMilliseconds)) : new Date(createdAtRaw as string | number | Date),
            (typeof updatedAtRaw === "object" && updatedAtRaw !== null && "epochMilliseconds" in updatedAtRaw && updatedAtRaw.epochMilliseconds) ? new Date(Number(updatedAtRaw.epochMilliseconds)) : new Date(updatedAtRaw as string | number | Date)
        );
    }

    static toPersistence(data: CreateUserAccountBlockInput) {
        return {
            user_id: data.user_id,
            blocked_by: data.blocked_by,
            reason: data.reason as Varchar<1000>
        };
    }
}
