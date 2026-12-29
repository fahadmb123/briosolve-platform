import { VerificationDocument } from "./verificationDocument.entity";
import { KYC_STATUS, KYC_DOCUMENT_TYPES } from "../../../../shared/constants/domain";

export interface VerificationProfileUser {
    id: string;
    name: string;
    email: string;
    phone: string | null;
}

export interface VerificationProfileService {
    id: string;
    name: string;
}

export class VerificationProfile {
    constructor(
        public readonly id: string,
        public readonly user_id: string,
        public readonly business_name: string,
        public readonly experience: string,
        public readonly bio: string,
        public readonly profile_image: string | null,
        public readonly kyc_status: string,
        public readonly created_at: Date,
        public readonly updated_at: Date,
        public readonly user: VerificationProfileUser,
        public readonly services: VerificationProfileService[],
        public readonly documents: VerificationDocument[]
    ) {}

    hasUploadedDocuments(): boolean {
        return this.documents.length > 0;
    }

    hasPendingDocuments(): boolean {
        return this.documents.some((doc) => doc.status === KYC_STATUS.PENDING);
    }

    areAllDocumentsApproved(): boolean {
        return this.documents.length > 0 && this.documents.every((doc) => doc.status === KYC_STATUS.APPROVED);
    }

    hasRejectedDocuments(): boolean {
        return this.documents.some((doc) => doc.status === KYC_STATUS.REJECTED);
    }

    getEffectiveKycStatus(): string {
        if (this.hasPendingDocuments()) {
            return KYC_STATUS.PENDING;
        }
        const hasIdentity = this.documents.some((d) => d.document_type === KYC_DOCUMENT_TYPES.IDENTITY && d.status === KYC_STATUS.APPROVED);
        const hasCertificate = this.documents.some((d) => d.document_type === KYC_DOCUMENT_TYPES.CERTIFICATE && d.status === KYC_STATUS.APPROVED);
        if (hasIdentity && hasCertificate) {
            return KYC_STATUS.APPROVED;
        }
        if (this.documents.length > 0 && this.documents.every((d) => d.status === KYC_STATUS.REJECTED)) {
            return KYC_STATUS.REJECTED;
        }
        if (this.areAllDocumentsApproved()) {
            return KYC_STATUS.APPROVED;
        }
        return this.kyc_status;
    }

    matchesSearch(query: string): boolean {
        const q = query.trim().toLowerCase();
        return (
            this.user.email.toLowerCase().includes(q) ||
            this.user.name.toLowerCase().includes(q) ||
            this.business_name.toLowerCase().includes(q)
        );
    }
}
