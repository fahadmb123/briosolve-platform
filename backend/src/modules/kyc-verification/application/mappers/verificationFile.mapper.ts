import { Temporal } from "@js-temporal/polyfill";
import type { Prisma } from "@prisma/client";
import { VerificationFile } from "../../domain/entities/verificationFile.entity";
import { StorageUtil } from "../../../../shared/utils/storage.util";

export type VerificationFileRecord = Prisma.VerificationFileGetPayload<{}>;
export type VerificationFileRaw = VerificationFileRecord;

export class VerificationFileMapper {
    static toDomain(record: VerificationFileRecord): VerificationFile {
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        return new VerificationFile(
            record.id,
            record.document_id,
            StorageUtil.getPublicUrl(record.file_url) ?? record.file_url,
            createdAtRaw && typeof createdAtRaw === "object" && "epochMilliseconds" in createdAtRaw
                ? new Date(Number(createdAtRaw.epochMilliseconds))
                : new Date(createdAtRaw as string | number | Date)
        );
    }

    static toPersistence(documentId: string, fileUrl: string) {
        return {
            document_id: documentId as never,
            file_url: fileUrl as never,
            created_at: Temporal.Now.instant()
        };
    }
}
