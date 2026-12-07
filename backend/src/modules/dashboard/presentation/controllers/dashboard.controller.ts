import { RESPONSE_MESSAGES } from "../../../../shared/constants/messages";
import { Request, Response } from "express";
import { BaseController } from "../../../../shared/base/controller/baseController";
import { IUseCase } from "../../../../shared/interfaces/use-cases/IUseCase";
import { GetProviderDashboardRequestDto } from "../../application/dtos/request/get-provider-dashboard.dto";
import { ProviderDashboardResponseDto } from "../../application/dtos/response/provider-dashboard-response.dto";
import { AdminDashboardResponseDto } from "../../application/dtos/response/admin-dashboard-response.dto";
import { GetAdminAuditLogsRequestDto } from "../../application/dtos/request/get-admin-audit-logs.dto";
import { AdminAuditLogsResponseDto } from "../../application/dtos/response/admin-audit-logs-response.dto";
import { GetAdminAnalyticsRequestDto } from "../../application/dtos/request/get-admin-analytics.dto";
import { AdminAnalyticsResponseDto } from "../../application/dtos/response/admin-analytics-response.dto";

export class DashboardController extends BaseController {
    constructor(
        private readonly _getProviderDashboardUseCase: IUseCase<GetProviderDashboardRequestDto, ProviderDashboardResponseDto>,
        private readonly _getAdminDashboardUseCase: IUseCase<void, AdminDashboardResponseDto>,
        private readonly _getAdminAuditLogsUseCase: IUseCase<GetAdminAuditLogsRequestDto, AdminAuditLogsResponseDto>,
        private readonly _getAdminAnalyticsUseCase: IUseCase<GetAdminAnalyticsRequestDto, AdminAnalyticsResponseDto>
    ) {
        super();
    }

    getProviderDashboard = async (req: Request, res: Response) => {
        const userId = req.user?.userId as string;
        const response = await this._getProviderDashboardUseCase.execute({ userId });

        return this.sendSuccess(res, RESPONSE_MESSAGES.DASHBOARD.PROVIDER_DASHBOARD_RETRIEVED_SUCCESSFULLY, response);
    };

    getAdminDashboard = async (_req: Request, res: Response) => {
        const response = await this._getAdminDashboardUseCase.execute();

        return this.sendSuccess(res, RESPONSE_MESSAGES.DASHBOARD.ADMIN_DASHBOARD_RETRIEVED_SUCCESSFULLY, response);
    };

    getAdminAuditLogs = async (req: Request, res: Response) => {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const type = req.query.type as string | undefined;
        const search = req.query.search as string | undefined;

        const response = await this._getAdminAuditLogsUseCase.execute({ page, limit, type, search });

        return this.sendSuccess(res, RESPONSE_MESSAGES.DASHBOARD.ADMIN_AUDIT_LOGS_RETRIEVED_SUCCESSFULLY, response);
    };

    getAdminAnalytics = async (req: Request, res: Response) => {
        const timeframe = req.query.timeframe as string | undefined;
        const response = await this._getAdminAnalyticsUseCase.execute({ timeframe });

        return this.sendSuccess(res, RESPONSE_MESSAGES.DASHBOARD.ADMIN_ANALYTICS_RETRIEVED_SUCCESSFULLY, response);
    };
}
