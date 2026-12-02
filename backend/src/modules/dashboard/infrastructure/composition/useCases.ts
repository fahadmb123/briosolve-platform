import { dashboardRepository } from "./repositories";
import { GetProviderDashboardUseCase } from "../../application/use-cases/metrics/getProviderDashboard.useCase";
import { GetAdminDashboardUseCase } from "../../application/use-cases/metrics/getAdminDashboard.useCase";
import { GetAdminAuditLogsUseCase } from "../../application/use-cases/analytics/getAdminAuditLogs.useCase";
import { GetAdminAnalyticsUseCase } from "../../application/use-cases/analytics/getAdminAnalytics.useCase";

export const getProviderDashboardUseCase = new GetProviderDashboardUseCase(dashboardRepository);
export const getAdminDashboardUseCase = new GetAdminDashboardUseCase(dashboardRepository);
export const getAdminAuditLogsUseCase = new GetAdminAuditLogsUseCase(dashboardRepository);
export const getAdminAnalyticsUseCase = new GetAdminAnalyticsUseCase(dashboardRepository);
