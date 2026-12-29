import type { Prisma } from "@prisma/client";
import { User } from "../../domain/entities/user.entity";
import { CustomerProfileMapper, CustomerProfileRecord } from "./customerProfile.mapper";
import { ProviderProfileMapper, ProviderProfileRecord } from "./providerProfile.mapper";
import { UserResponseDto } from "../../../user-management/application/dtos/response/user/user-dto";
import { RegisterCustomerInput } from "../dtos/request/register-customer.dto";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type UserRecord = Prisma.UserGetPayload<{}>;

export class UserMapper {
    static toDomain(record: UserRecord): User {
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const updatedAtRaw = record.updated_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        return new User(
            record.id,
            record.name,
            record.email,
            record.phone ?? null,
            record.password_hash,
            record.role,
            record.status,
            record.email_verified,
            record.phone_verified,
            (record as { current_address?: string | null }).current_address || record.current_address_id,
            (typeof createdAtRaw === "object" && createdAtRaw !== null && "epochMilliseconds" in createdAtRaw && createdAtRaw.epochMilliseconds) ? new Date(Number(createdAtRaw.epochMilliseconds)) : new Date(createdAtRaw as string | number | Date),
            (typeof updatedAtRaw === "object" && updatedAtRaw !== null && "epochMilliseconds" in updatedAtRaw && updatedAtRaw.epochMilliseconds) ? new Date(Number(updatedAtRaw.epochMilliseconds)) : new Date(updatedAtRaw as string | number | Date),
            record.customer_profile ? CustomerProfileMapper.toDomain(record.customer_profile as CustomerProfileRecord) : null,
            record.provider_profile ? ProviderProfileMapper.toDomain(record.provider_profile as ProviderProfileRecord) : null
        );
    }

    static toDto(user: User): UserResponseDto{
        return {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role as "CUSTOMER" | "ADMIN" | "INVESTIGATOR" | "PROVIDER",
            status: user.status as "ACTIVE" | "INACTIVE" | "BLOCKED",
            email_verified: user.email_verified,
            phone_verified: user.phone_verified,
            current_address_id: user.current_address_id,
            created_at: user.created_at,
            updated_at: user.updated_at,
            customer_profile: user.customer_profile,
            provider_profile: user.provider_profile
        };
    }

    static toPersistence(data: RegisterCustomerInput, role: "CUSTOMER" | "ADMIN" | "INVESTIGATOR" | "PROVIDER" = USER_ROLES.CUSTOMER) {
        return {
            name: data.name as never,
            email: data.email as never,
            password_hash: (data.password || APPLICATION_CONSTANTS.AUTH.EMPTY) as never,
            phone: (data.phone ?? null) as never,
            role: role as never,
            status: APPLICATION_CONSTANTS.AUTH.ACTIVE as never,
            email_verified: true,
            phone_verified: false
        };
    }
}