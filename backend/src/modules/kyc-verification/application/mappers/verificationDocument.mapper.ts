import type { Prisma } from "@prisma/client";
import { VerificationDocument, VerificationDocumentType, VerificationDocumentStatus } from "../../domain/entities/verificationDocument.entity";
import { VerificationFileMapper, VerificationFileRecord } from "./verificationFile.mapper";
import { CreateVerificationDocumentInputDto } from "../dtos/verification-document/request/create-verification-document.dto";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type VerificationDocumentRecord = Prisma.VerificationDocumentGetPayload<{}>;
export type VerificationDocumentRaw = VerificationDocumentRecord;

export class VerificationDocumentMapper {
    static toDomain(record: VerificationDocumentRecord): VerificationDocument {
        const createdAtRaw = record.created_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;
        const updatedAtRaw = record.updated_at as string | number | Date | { epochMilliseconds?: bigint | number } | null | undefined;

        return new VerificationDocument(
            record.id,
            record.provider_id,
            record.document_type as VerificationDocumentType,
            record.document_name,
            record.status as VerificationDocumentStatus,
            record.rejection_reason ?? null,
            createdAtRaw && typeof createdAtRaw === "object" && "epochMilliseconds" in createdAtRaw
                ? new Date(Number(createdAtRaw.epochMilliseconds))
                : new Date(createdAtRaw as string | number | Date),
            updatedAtRaw && typeof updatedAtRaw === "object" && "epochMilliseconds" in updatedAtRaw
                ? new Date(Number(updatedAtRaw.epochMilliseconds))
                : new Date(updatedAtRaw as string | number | Date),
            record.files ? record.files.map((file: unknown) => VerificationFileMapper.toDomain(file as VerificationFileRecord)) : undefined
        );
    }

    static toPersistence(input: CreateVerificationDocumentInputDto) {
        return {
            provider_id: input.provider_id as never,
            document_type: input.document_type as never,
            document_name: input.document_name as never,
            status: APPLICATION_CONSTANTS.KYC_VERIFICATION.PENDING as never,
            rejection_reason: null as never
        };
    }
}
