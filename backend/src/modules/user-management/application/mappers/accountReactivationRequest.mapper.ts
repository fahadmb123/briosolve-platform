import { Varchar } from "@prisma/orm-postgres/target/codec-types";
import type { Prisma } from "@prisma/client";
import { AccountReactivationRequest } from "../../domain/entities/accountReactivationRequest.entity";
import { CreateReactivationRequestInput } from "../../domain/repositories/IAccountReactivationRequestRepository";
import { UserMapper, UserRecord } from "./user.mapper";
import { UserAccountBlockMapper, UserAccountBlockRecord } from "./userAccountBlock.mapper";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type AccountReactivationRequestRecord = Prisma.AccountReactivationRequestGetPayload<{}>;

export class AccountReactivationRequestMapper {
    static toDomain(record: AccountReactivationRequestRecord): AccountReactivationRequest {
        const reviewedAtRaw = record.reviewed_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const updatedAtRaw = record.updated_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        return new AccountReactivationRequest(
            record.id,
            record.user_id,
            record.block_id,
            record.reason,
            record.status,
            record.reviewed_by || null,
            reviewedAtRaw ? ((typeof reviewedAtRaw === "object" && reviewedAtRaw !== null && "epochMilliseconds" in reviewedAtRaw && reviewedAtRaw.epochMilliseconds) ? new Date(Number(reviewedAtRaw.epochMilliseconds)) : new Date(reviewedAtRaw as string | number | Date)) : null,
            (typeof createdAtRaw === "object" && createdAtRaw !== null && "epochMilliseconds" in createdAtRaw && createdAtRaw.epochMilliseconds) ? new Date(Number(createdAtRaw.epochMilliseconds)) : new Date(createdAtRaw as string | number | Date),
            (typeof updatedAtRaw === "object" && updatedAtRaw !== null && "epochMilliseconds" in updatedAtRaw && updatedAtRaw.epochMilliseconds) ? new Date(Number(updatedAtRaw.epochMilliseconds)) : new Date(updatedAtRaw as string | number | Date),
            record.user ? UserMapper.toDomain(record.user as UserRecord) : undefined,
            record.block ? UserAccountBlockMapper.toDomain(record.block as UserAccountBlockRecord) : undefined,
            record.reviewer ? UserMapper.toDomain(record.reviewer as UserRecord) : null
        );
    }

    static toPersistence(data: CreateReactivationRequestInput) {
        return {
            user_id: data.user_id,
            block_id: data.block_id,
            reason: data.reason as Varchar<1000>,
            status: APPLICATION_CONSTANTS.USER_MANAGEMENT.PENDING
        };
    }
}
