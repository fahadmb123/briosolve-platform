import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { requireRole } from "../../../../shared/middlewares/role.middleware";
import { DashboardRouteDependencies } from "../types/dashboard-route-dependencies";
import { DASHBOARD_ROUTES } from "../constants/dashboard.routes.constants";

export function buildDashboardRoute(dependencies: DashboardRouteDependencies): Router {
  const router = Router();

  router.get(
    DASHBOARD_ROUTES.PROVIDER,
    authMiddleware,
    requireRole(["PROVIDER"]),
    dependencies.dashboard.getProviderDashboard
  );

  router.get(
    DASHBOARD_ROUTES.ADMIN,
    authMiddleware,
    requireRole(["ADMIN"]),
    dependencies.dashboard.getAdminDashboard
  );

  router.get(
    DASHBOARD_ROUTES.ADMIN_AUDIT_LOGS,
    authMiddleware,
    requireRole(["ADMIN"]),
    dependencies.dashboard.getAdminAuditLogs
  );

  router.get(
    DASHBOARD_ROUTES.ADMIN_ANALYTICS,
    authMiddleware,
    requireRole(["ADMIN"]),
    dependencies.dashboard.getAdminAnalytics
  );

  return router;
}
