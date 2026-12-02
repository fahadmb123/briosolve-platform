import { ProviderDashboardResponseDto } from "../../application/dtos/response/provider-dashboard-response.dto";
import { AdminDashboardResponseDto } from "../../application/dtos/response/admin-dashboard-response.dto";
import { AdminAuditLogEntry, AdminAuditLogsResponseDto } from "../../application/dtos/response/admin-audit-logs-response.dto";
import { AdminAnalyticsResponseDto } from "../../application/dtos/response/admin-analytics-response.dto";
import { GetAdminAuditLogsRequestDto } from "../../application/dtos/request/get-admin-audit-logs.dto";

export { AdminAuditLogEntry, AdminAuditLogsResponseDto, AdminAnalyticsResponseDto };

export interface DashboardRow {
  id?: string;
  name?: string;
  title?: string;
  status?: string;
  amount?: number | string | object;
  total_amount?: number | string | object;
  budget?: number;
  price?: number;
  created_at?: Date | string;
  updated_at?: Date | string;
  customer_id?: string;
  provider_id?: string;
  user_id?: string;
  request_id?: string;
  service_request_id?: string;
  category_id?: string;
  kyc_status?: string;
  type?: string;
  message?: string;
  role?: string;
  is_blocked?: boolean;
  city?: string;
  district?: string;
  area?: string;
  state?: string;
  address_id?: string;
  [key: string]: unknown;
}

export interface RawAuditLogSources {
  bookings: DashboardRow[];
  requests: DashboardRow[];
  quotations: DashboardRow[];
  tickets: DashboardRow[];
  profiles: DashboardRow[];
  notifications: DashboardRow[];
  customers: DashboardRow[];
}

export interface RawAnalyticsSources {
  users: DashboardRow[];
  providerProfiles: DashboardRow[];
  requests: DashboardRow[];
  quotations: DashboardRow[];
  bookings: DashboardRow[];
  categories: DashboardRow[];
  addresses: DashboardRow[];
  tickets: DashboardRow[];
}

export interface IDashboardRepository {
  getProviderDashboardData(userId: string): Promise<ProviderDashboardResponseDto>;
  getAdminDashboardData(): Promise<AdminDashboardResponseDto>;
  getRawAuditLogSources(): Promise<RawAuditLogSources>;
  getRawAnalyticsSources(): Promise<RawAnalyticsSources>;
  getAdminAuditLogs?(params?: GetAdminAuditLogsRequestDto): Promise<AdminAuditLogsResponseDto>;
}
