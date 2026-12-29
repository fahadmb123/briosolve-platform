import type { Prisma } from "@prisma/client";
import { VerificationProfile } from "../../domain/entities/verificationProfile.entity";
import { VerificationDocumentMapper, VerificationDocumentRecord } from "./verificationDocument.mapper";
import { AdminKycDossier } from "../dtos/admin/response/get-admin-kyc.dto";
import { StorageUtil } from "../../../../shared/utils/storage.util";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export type VerificationProfileRecord = Prisma.ProviderProfileGetPayload<{}>;

export class VerificationProfileMapper {
    static toDomain(record: VerificationProfileRecord): VerificationProfile {
        const documents = (record.verification_documents || []).map((doc) =>
            VerificationDocumentMapper.toDomain(doc as VerificationDocumentRecord)
        );

        const createdAtRaw: unknown = record.created_at;
        const updatedAtRaw: unknown = record.updated_at;

        const createdAt = createdAtRaw && typeof createdAtRaw === "object" && "epochMilliseconds" in createdAtRaw
            ? new Date(Number(createdAtRaw.epochMilliseconds))
            : new Date(createdAtRaw as string | number | Date);

        const updatedAt = updatedAtRaw && typeof updatedAtRaw === "object" && "epochMilliseconds" in updatedAtRaw
            ? new Date(Number(updatedAtRaw.epochMilliseconds))
            : new Date(updatedAtRaw as string | number | Date);

        return new VerificationProfile(
            record.id,
            record.user_id,
            record.business_name || APPLICATION_CONSTANTS.KYC_VERIFICATION.EMPTY,
            record.experience || APPLICATION_CONSTANTS.KYC_VERIFICATION.EMPTY,
            record.bio || APPLICATION_CONSTANTS.KYC_VERIFICATION.EMPTY,
            StorageUtil.getPublicUrl(record.profile_image),
            record.kyc_status || APPLICATION_CONSTANTS.KYC_VERIFICATION.NOT_SUBMITTED,
            createdAt,
            updatedAt,
            {
                id: record.user?.id || APPLICATION_CONSTANTS.KYC_VERIFICATION.EMPTY,
                name: record.user?.name || APPLICATION_CONSTANTS.KYC_VERIFICATION.EMPTY,
                email: record.user?.email || APPLICATION_CONSTANTS.KYC_VERIFICATION.EMPTY,
                phone: record.user?.phone ?? null,
            },
            (record.services || []).map((s: { id: string; service_id?: string; service?: { id: string; name: string } | null }) => ({
                id: s.service?.id || s.id,
                name: s.service?.name || APPLICATION_CONSTANTS.KYC_VERIFICATION.SERVICE,
            })),
            documents
        );
    }

    static toDossier(profile: VerificationProfile): AdminKycDossier {
        return {
            id: profile.id,
            user_id: profile.user_id,
            business_name: profile.business_name,
            experience: profile.experience,
            bio: profile.bio,
            profile_image: profile.profile_image,
            kyc_status: profile.getEffectiveKycStatus(),
            created_at: profile.created_at,
            updated_at: profile.updated_at,
            user: {
                id: profile.user.id,
                name: profile.user.name,
                email: profile.user.email,
                phone: profile.user.phone,
            },
            services: profile.services.map((s) => ({
                id: s.id,
                name: s.name,
            })),
            documents: profile.documents.map((doc) => ({
                id: doc.id,
                document_type: doc.document_type,
                document_name: doc.document_name,
                status: doc.status,
                rejection_reason: doc.rejection_reason,
                created_at: doc.created_at,
                files: (doc.files || []).map((f) => ({
                    id: f.id,
                    file_url: f.file_url,
                })),
            })),
        };
    }
}
