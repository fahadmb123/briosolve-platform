export interface AdminDashboardResponseDto {
  kpis: {
    totalCustomers: number;
    totalProviders: number;
    verifiedProviders: number;
    pendingVerifications: number;
    activeRequests: number;
    totalQuotations: number;
    activeBookings: number;
    openInvestigations: number;
    totalVolume: number;
    currentMonthVolume: number;
    currentMonthSales: number;
  };
  monthlyTrends: Array<{
    month: string;
    bookingsCount: number;
    quotationsCount: number;
    volume: number;
  }>;
  periodTrends?: {
    DAILY: Array<{ month: string; bookingsCount: number; quotationsCount: number; volume: number }>;
    WEEKLY: Array<{ month: string; bookingsCount: number; quotationsCount: number; volume: number }>;
    MONTHLY: Array<{ month: string; bookingsCount: number; quotationsCount: number; volume: number }>;
    YEARLY: Array<{ month: string; bookingsCount: number; quotationsCount: number; volume: number }>;
  };
  periodTelemetry?: {
    DAILY: { volume: number; sales: number; label: string; sub: string };
    WEEKLY: { volume: number; sales: number; label: string; sub: string };
    MONTHLY: { volume: number; sales: number; label: string; sub: string };
    YEARLY: { volume: number; sales: number; label: string; sub: string };
  };
  recentOrders: Array<{
    id: string;
    bookingNumber: string;
    customerName: string;
    serviceTitle: string;
    totalAmount: number;
    status: string;
    createdAt: string;
  }>;
  recentActivity: Array<{
    id: string;
    type: string;
    title: string;
    message: string;
    createdAt: string;
  }>;
  operationalHealth: {
    dbStatus: string;
    redisStatus: string;
    uptimeSeconds: number;
  };
}
