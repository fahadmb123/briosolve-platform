export type QuotationType = "FIXED" | "ESTIMATED" | "INSPECTION_REQUIRED";

export type QuotationValidity = "24_HOURS" | "48_HOURS" | "3_DAYS" | "7_DAYS";

export type QuotationStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "WITHDRAWN";

export interface QuotationFormData {
  amount: number | "";
  quotationType: QuotationType;
  workDescription: string;
  includedItems: string[];
  excludedItems: string[];
  estimatedDuration: string;
  availableDateTime: string;
  validUntil: QuotationValidity | string;
  extraChargePolicy: string;
}

export interface SubmitQuotationPayload {
  serviceRequestId: string;
  amount: number;
  quotationType: QuotationType;
  workDescription: string;
  includedItems: string[];
  excludedItems: string[];
  estimatedDuration?: string;
  availableDateTime?: string;
  validUntil: string;
  extraChargePolicy: string;
}

export interface UpdateQuotationPayload {
  id: string;
  amount: number;
  quotationType: QuotationType;
  workDescription: string;
  includedItems: string[];
  excludedItems: string[];
  estimatedDuration?: string;
  availableDateTime?: string;
  validUntil: string;
  extraChargePolicy: string;
}

export interface ProviderQuotationItem {
  id: string;
  serviceRequestId: string;
  serviceRequestTitle?: string | null;
  categoryName?: string | null;
  amount: number;
  quotationType: QuotationType;
  workDescription: string;
  includedItems: string[];
  excludedItems: string[];
  estimatedDuration: string | null;
  availableDateTime: string | null;
  validUntil: string;
  validUntilDate: string;
  extraChargePolicy: string;
  status: QuotationStatus;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RequestQuotationProvider {
  id: string;
  userId: string;
  name: string;
  businessName: string;
  profileImage: string | null;
  experience: string;
  completedJobs: number;
  phone: string | null;
  email: string | null;
  isVerifiedPro?: boolean;
}

export interface RequestQuotationItem {
  id: string;
  serviceRequestId: string;
  providerId: string;
  provider: RequestQuotationProvider;
  amount: number;
  quotationType: QuotationType;
  workDescription: string;
  includedItems: string[];
  excludedItems: string[];
  estimatedDuration: string | null;
  availableDateTime: string | null;
  validUntil: string;
  validUntilDate: string;
  extraChargePolicy: string;
  status: QuotationStatus;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RequestQuotationsResponse {
  quotations: RequestQuotationItem[];
  total: number;
  acceptedQuotationId: string | null;
}

export interface GetMyQuotationsParams {
  page?: number;
  limit?: number;
  status?: string;
  sortBy?: "NEWEST" | "OLDEST";
}

export interface GetMyQuotationsResponse {
  quotations: ProviderQuotationItem[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  counts: Record<string, number>;
}

export interface QuotationRankingItem {
  quotationId: string;
  providerName: string;
  rank: number;
  score: number;
  pros: string[];
  cons: string[];
  verdict: string;
}

export interface CompareQuotationsResponse {
  recommendedWinnerId: string;
  rankings: QuotationRankingItem[];
  aiSummary: string;
}

export interface AiChatMessageItem {
  id: string;
  role: "user" | "model";
  content: string;
  toolCalls?: Array<{ name?: string; functionCall?: { name?: string } }> | null;
  createdAt?: string | Date;
}

export interface SendAiChatMessagePayload {
  message: string;
  serviceRequestId?: string;
}

export interface SendAiChatMessageResponse {
  message: string;
  toolCalls?: Array<{ name?: string; functionCall?: { name?: string } }>;
}
