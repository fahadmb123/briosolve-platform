import type { Prisma } from "@prisma/client";
import { Address } from "../../domain/entities/address.entity";

export type AddressRecord = Prisma.AddressGetPayload<{}>;

export class AddressMapper {
    static toDomain(record: AddressRecord): Address {
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const updatedAtRaw = record.updated_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        return new Address(
            record.id,
            record.user_id,
            record.house_no ?? null,
            record.area,
            record.city,
            record.district,
            record.state,
            record.country,
            record.pincode,
            record.landmark ?? null,
            record.type,
            record.latitude ? Number(record.latitude) : null,
            record.longitude ? Number(record.longitude) : null,
            (typeof createdAtRaw === "object" && createdAtRaw !== null && "epochMilliseconds" in createdAtRaw && createdAtRaw.epochMilliseconds) ? new Date(Number(createdAtRaw.epochMilliseconds)) : new Date(createdAtRaw as string | number | Date),
            (typeof updatedAtRaw === "object" && updatedAtRaw !== null && "epochMilliseconds" in updatedAtRaw && updatedAtRaw.epochMilliseconds) ? new Date(Number(updatedAtRaw.epochMilliseconds)) : new Date(updatedAtRaw as string | number | Date)
        );
    }

    static toPersistence(userId: string, data: Omit<Address, "id" | "created_at" | "updated_at">) {
        return {
            user_id: userId,
            house_no: data.house_no,
            area: data.area,
            city: data.city,
            district: data.district,
            state: data.state,
            country: data.country,
            pincode: data.pincode,
            landmark: data.landmark,
            type: data.type,
            latitude: data.latitude,
            longitude: data.longitude,
        };
    }
}
