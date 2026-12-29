import type { DashboardRow } from "../../domain/repositories/IDashboard.repository";
import { ProviderDashboardResponseDto } from "../dtos/response/provider-dashboard-response.dto";
import { AdminDashboardResponseDto } from "../dtos/response/admin-dashboard-response.dto";
import { toDateObj, toIsoString } from "../services/dashboard-date.service";
import { USER_ROLES } from "../../../../shared/constants/domain";
import { APPLICATION_CONSTANTS } from "../../../../shared/constants/application";

export interface ProviderDashboardRawData {
  user: DashboardRow | null;
  profile: DashboardRow | null;
  allCategories: DashboardRow[];
  allBookings: DashboardRow[];
  allQuotations: DashboardRow[];
  availableRequests: DashboardRow[];
  customers: DashboardRow[];
  addresses: DashboardRow[];
  reqQuotes: DashboardRow[];
  notifications: DashboardRow[];
  bookingRequests: DashboardRow[];
  bookingCustomers: DashboardRow[];
  bookingAddresses: DashboardRow[];
  reviews?: DashboardRow[];
}

export interface AdminDashboardRawData {
  allUsers: DashboardRow[];
  providerProfiles: DashboardRow[];
  allRequests: DashboardRow[];
  allQuotations: DashboardRow[];
  allBookings: DashboardRow[];
  openInvestigations: number;
  latestBookings: DashboardRow[];
  customers: DashboardRow[];
  requests: DashboardRow[];
  notifications: DashboardRow[];
}

export class DashboardMapper {
  static toProviderDashboard(raw: ProviderDashboardRawData): ProviderDashboardResponseDto {
    if (!raw.profile) {
      return {
        provider: {
          id: APPLICATION_CONSTANTS.DASHBOARD.EMPTY,
          name: raw.user?.name || APPLICATION_CONSTANTS.DASHBOARD.PROVIDER,
          businessName: APPLICATION_CONSTANTS.DASHBOARD.PROVIDER_BUSINESS,
          isVerified: false,
          serviceArea: APPLICATION_CONSTANTS.DASHBOARD.NOT_CONFIGURED,
          serviceRadiusKm: 20,
          rating: 0,
          reviewCount: 0,
        },
        stats: {
          newRequestsCount: 0,
          activeQuotationsCount: 0,
          acceptedBookingsCount: 0,
          completedServicesCount: 0,
          averageRating: 0,
          totalEarnings: 0,
        },
        timeframeTrends: {
          WEEKLY: [],
          MONTHLY: [],
          YEARLY: [],
        },
        activeBookings: [],
        opportunities: [],
        recentActivity: [],
      };
    }

    const categoryMap = new Map(raw.allCategories.map((c) => [c.id, c.name]));
    const customerMap = new Map(raw.customers.map((c) => [c.id, c.name]));
    const addressMap = new Map(
      raw.addresses.map((a) => [
        a.id,
        [a.city || a.district || a.area, a.state].filter(Boolean).join(APPLICATION_CONSTANTS.DASHBOARD.STR_),
      ])
    );

    const opportunities = raw.availableRequests.map((r) => {
      const count = raw.reqQuotes.filter((q) => q.service_request_id === r.id).length;
      return {
        id: String(r.id ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        title: String(r.title ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        categoryName: categoryMap.get(r.category_id) || APPLICATION_CONSTANTS.DASHBOARD.SERVICE,
        description: String(r.description ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        urgency: String(r.urgency ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        location: addressMap.get(r.address_id) || APPLICATION_CONSTANTS.DASHBOARD.LOCAL_AREA,
        customerName: customerMap.get(r.customer_id) || APPLICATION_CONSTANTS.DASHBOARD.CUSTOMER,
        quotationsCount: count,
        createdAt: toIsoString(r.created_at),
      };
    });

    const activeQuotations = raw.allQuotations.filter((q) => q.status === APPLICATION_CONSTANTS.DASHBOARD.PENDING);
    const acceptedBookings = raw.allBookings.filter((b) =>
      ([APPLICATION_CONSTANTS.DASHBOARD.CONFIRMED, APPLICATION_CONSTANTS.DASHBOARD.EN_ROUTE, APPLICATION_CONSTANTS.DASHBOARD.INSPECTION, APPLICATION_CONSTANTS.DASHBOARD.IN_PROGRESS, APPLICATION_CONSTANTS.DASHBOARD.PAYMENT_PENDING] as readonly string[]).includes(String(b.status ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY))
    );
    const completedBookings = raw.allBookings.filter((b) => b.status === APPLICATION_CONSTANTS.DASHBOARD.COMPLETED);

    const bookingRequestMap = new Map(raw.bookingRequests.map((r) => [r.id, r]));
    const bookingCustomerMap = new Map(raw.bookingCustomers.map((u) => [u.id, u.name]));
    const bookingAddressMap = new Map(
      raw.bookingAddresses.map((a) => [
        a.id,
        [a.city || a.district || a.area, a.state].filter(Boolean).join(APPLICATION_CONSTANTS.DASHBOARD.STR_),
      ])
    );

    const formattedActiveBookings = acceptedBookings.slice(0, 5).map((b) => {
      const sr = bookingRequestMap.get(b.service_request_id);
      return {
        id: String(b.id ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        bookingNumber: String(b.booking_number ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        status: String(b.status ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        scheduledDate: b.scheduled_date ? String(b.scheduled_date) : null,
        scheduledTime: b.scheduled_time ? String(b.scheduled_time) : null,
        serviceTitle: sr?.title || APPLICATION_CONSTANTS.DASHBOARD.ASSIGNED_SERVICE,
        categoryName: sr ? (categoryMap.get(sr.category_id) || APPLICATION_CONSTANTS.DASHBOARD.SERVICE) : APPLICATION_CONSTANTS.DASHBOARD.SERVICE,
        customerName: bookingCustomerMap.get(b.customer_id) || APPLICATION_CONSTANTS.DASHBOARD.CLIENT,
        location: sr ? (bookingAddressMap.get(sr.address_id) || APPLICATION_CONSTANTS.DASHBOARD.CLIENT_LOCATION) : APPLICATION_CONSTANTS.DASHBOARD.CLIENT_LOCATION,
        totalAmount: Number(b.total_amount || 0),
      };
    });

    const totalEarnings = completedBookings.reduce((sum, b) => {
      const net = Number(b.total_amount || 0) - Number(b.platform_fee || 0);
      return sum + Math.max(0, net);
    }, 0);

    const isVerified = raw.profile.kyc_status === APPLICATION_CONSTANTS.DASHBOARD.APPROVED;
    const visibleReviews = Array.isArray(raw.reviews) ? raw.reviews : [];
    const reviewCount = visibleReviews.length;
    const averageRating =
      reviewCount > 0
        ? Number(
          (
            visibleReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
            reviewCount
          ).toFixed(1)
        )
        : 0;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const monthNames = [APPLICATION_CONSTANTS.DASHBOARD.JAN, APPLICATION_CONSTANTS.DASHBOARD.FEB, APPLICATION_CONSTANTS.DASHBOARD.MAR, APPLICATION_CONSTANTS.DASHBOARD.APR, APPLICATION_CONSTANTS.DASHBOARD.MAY, APPLICATION_CONSTANTS.DASHBOARD.JUN, APPLICATION_CONSTANTS.DASHBOARD.JUL, APPLICATION_CONSTANTS.DASHBOARD.AUG, APPLICATION_CONSTANTS.DASHBOARD.SEP, APPLICATION_CONSTANTS.DASHBOARD.OCT, APPLICATION_CONSTANTS.DASHBOARD.NOV, APPLICATION_CONSTANTS.DASHBOARD.DEC];

    const monthlyTrends: Array<{ label: string; earnings: number; jobs: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const m = d.getMonth();
      const y = d.getFullYear();
      const mBookings = raw.allBookings.filter((b) => {
        const bd = toDateObj(b.created_at);
        return bd.getMonth() === m && bd.getFullYear() === y && b.status === APPLICATION_CONSTANTS.DASHBOARD.COMPLETED;
      });
      const earnings = mBookings.reduce((sum, b) => {
        const net = Number(b.total_amount || 0) - Number(b.platform_fee || 0);
        return sum + Math.max(0, net);
      }, 0);
      monthlyTrends.push({
        label: monthNames[m],
        earnings,
        jobs: mBookings.length,
      });
    }

    const weeklyTrends: Array<{ label: string; earnings: number; jobs: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const wEnd = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      const wStart = new Date(now.getTime() - (i + 1) * 7 * 24 * 60 * 60 * 1000);
      const wBookings = raw.allBookings.filter((b) => {
        const bd = toDateObj(b.created_at).getTime();
        return bd >= wStart.getTime() && bd < wEnd.getTime() && b.status === APPLICATION_CONSTANTS.DASHBOARD.COMPLETED;
      });
      const earnings = wBookings.reduce((sum, b) => {
        const net = Number(b.total_amount || 0) - Number(b.platform_fee || 0);
        return sum + Math.max(0, net);
      }, 0);
      weeklyTrends.push({
        label: `W${6 - i}`,
        earnings,
        jobs: wBookings.length,
      });
    }

    const yearlyTrends: Array<{ label: string; earnings: number; jobs: number }> = [];
    for (let i = 3; i >= 0; i--) {
      const targetY = currentYear - i;
      const yBookings = raw.allBookings.filter((b) => {
        const bd = toDateObj(b.created_at);
        return bd.getFullYear() === targetY && b.status === APPLICATION_CONSTANTS.DASHBOARD.COMPLETED;
      });
      const earnings = yBookings.reduce((sum, b) => {
        const net = Number(b.total_amount || 0) - Number(b.platform_fee || 0);
        return sum + Math.max(0, net);
      }, 0);
      yearlyTrends.push({
        label: String(targetY),
        earnings,
        jobs: yBookings.length,
      });
    }

    return {
      provider: {
        id: String(raw.profile.id ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        name: raw.user?.name || APPLICATION_CONSTANTS.DASHBOARD.PROVIDER,
        businessName: String(raw.profile.business_name || raw.user?.name || APPLICATION_CONSTANTS.DASHBOARD.PROVIDER_BUSINESS),
        isVerified,
        serviceArea: raw.profile.business_name ? `${raw.profile.service_radius_km || 20} km Coverage` : APPLICATION_CONSTANTS.DASHBOARD.LOCAL,
        serviceRadiusKm: Number(raw.profile.service_radius_km || 20),
        rating: averageRating,
        reviewCount,
      },
      stats: {
        newRequestsCount: raw.availableRequests.length,
        activeQuotationsCount: activeQuotations.length,
        acceptedBookingsCount: acceptedBookings.length,
        completedServicesCount: completedBookings.length,
        averageRating,
        totalEarnings,
      },
      timeframeTrends: {
        WEEKLY: weeklyTrends,
        MONTHLY: monthlyTrends,
        YEARLY: yearlyTrends,
      },
      activeBookings: formattedActiveBookings,
      opportunities,
      recentActivity: raw.notifications.map((n) => ({
        id: String(n.id ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        type: String(n.type ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        title: String(n.title ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        message: String(n.message ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
        createdAt: toIsoString(n.created_at),
      })),
    };
  }

  static toAdminDashboard(raw: AdminDashboardRawData): AdminDashboardResponseDto {
    const totalCustomers = raw.allUsers.filter((u) => u.role === USER_ROLES.CUSTOMER).length;
    const totalProviders = raw.allUsers.filter((u) => u.role === USER_ROLES.PROVIDER).length;
    const verifiedProviders = raw.providerProfiles.filter((p) => p.kyc_status === APPLICATION_CONSTANTS.DASHBOARD.APPROVED).length;
    const pendingVerifications = raw.providerProfiles.filter((p) => p.kyc_status === APPLICATION_CONSTANTS.DASHBOARD.PENDING).length;

    const activeRequests = raw.allRequests.filter((r) =>
      ([APPLICATION_CONSTANTS.DASHBOARD.PENDING, APPLICATION_CONSTANTS.DASHBOARD.ACTIVE, APPLICATION_CONSTANTS.DASHBOARD.IN_PROGRESS, APPLICATION_CONSTANTS.DASHBOARD.ACCEPTED] as readonly string[]).includes(String(r.status ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY))
    ).length;

    const activeBookings = raw.allBookings.filter((b) =>
      ([APPLICATION_CONSTANTS.DASHBOARD.CONFIRMED, APPLICATION_CONSTANTS.DASHBOARD.EN_ROUTE, APPLICATION_CONSTANTS.DASHBOARD.INSPECTION, APPLICATION_CONSTANTS.DASHBOARD.IN_PROGRESS, APPLICATION_CONSTANTS.DASHBOARD.PAYMENT_PENDING] as readonly string[]).includes(String(b.status ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY))
    ).length;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let currentMonthVolume = 0;
    let currentMonthSales = 0;
    let totalVolume = 0;

    let todayVolume = 0;
    let todaySales = 0;
    const todayStr = now.toDateString();

    const weekStartMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    let weekVolume = 0;
    let weekSales = 0;

    let yearVolume = 0;
    let yearSales = 0;

    raw.allBookings.forEach((b) => {
      const amt = Number(b.total_amount || 0);
      totalVolume += amt;
      const bDate = toDateObj(b.created_at);
      const bTime = bDate.getTime();

      if (bDate.toDateString() === todayStr) {
        todayVolume += amt;
        todaySales += 1;
      }

      if (bTime >= weekStartMs) {
        weekVolume += amt;
        weekSales += 1;
      }

      if (bDate.getMonth() === currentMonth && bDate.getFullYear() === currentYear) {
        currentMonthVolume += amt;
        currentMonthSales += 1;
      }

      if (bDate.getFullYear() === currentYear) {
        yearVolume += amt;
        yearSales += 1;
      }
    });

    const monthNames = [APPLICATION_CONSTANTS.DASHBOARD.JAN, APPLICATION_CONSTANTS.DASHBOARD.FEB, APPLICATION_CONSTANTS.DASHBOARD.MAR, APPLICATION_CONSTANTS.DASHBOARD.APR, APPLICATION_CONSTANTS.DASHBOARD.MAY, APPLICATION_CONSTANTS.DASHBOARD.JUN, APPLICATION_CONSTANTS.DASHBOARD.JUL, APPLICATION_CONSTANTS.DASHBOARD.AUG, APPLICATION_CONSTANTS.DASHBOARD.SEP, APPLICATION_CONSTANTS.DASHBOARD.OCT, APPLICATION_CONSTANTS.DASHBOARD.NOV, APPLICATION_CONSTANTS.DASHBOARD.DEC];
    const monthlyTrends: Array<{ month: string; bookingsCount: number; quotationsCount: number; volume: number }> = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const targetMonth = d.getMonth();
      const targetYear = d.getFullYear();
      const monthLabel = monthNames[targetMonth];

      const monthBookings = raw.allBookings.filter((b) => {
        const bDate = toDateObj(b.created_at);
        return bDate.getMonth() === targetMonth && bDate.getFullYear() === targetYear;
      });

      const monthQuotes = raw.allQuotations.filter((q) => {
        const qDate = toDateObj(q.created_at);
        return qDate.getMonth() === targetMonth && qDate.getFullYear() === targetYear;
      });

      const vol = monthBookings.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);

      monthlyTrends.push({
        month: monthLabel,
        bookingsCount: monthBookings.length,
        quotationsCount: monthQuotes.length,
        volume: vol,
      });
    }

    const dayNames = [APPLICATION_CONSTANTS.DASHBOARD.SUN, APPLICATION_CONSTANTS.DASHBOARD.MON, APPLICATION_CONSTANTS.DASHBOARD.TUE, APPLICATION_CONSTANTS.DASHBOARD.WED, APPLICATION_CONSTANTS.DASHBOARD.THU, APPLICATION_CONSTANTS.DASHBOARD.FRI, APPLICATION_CONSTANTS.DASHBOARD.SAT];
    const dailyTrends: Array<{ month: string; bookingsCount: number; quotationsCount: number; volume: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dStr = d.toDateString();
      const dayBookings = raw.allBookings.filter((b) => toDateObj(b.created_at).toDateString() === dStr);
      const dayQuotes = raw.allQuotations.filter((q) => toDateObj(q.created_at).toDateString() === dStr);
      const vol = dayBookings.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
      dailyTrends.push({
        month: dayNames[d.getDay()],
        bookingsCount: dayBookings.length,
        quotationsCount: dayQuotes.length,
        volume: vol,
      });
    }

    const weeklyTrends: Array<{ month: string; bookingsCount: number; quotationsCount: number; volume: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const wEnd = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      const wStart = new Date(now.getTime() - (i + 1) * 7 * 24 * 60 * 60 * 1000);
      const wBookings = raw.allBookings.filter((b) => {
        const bd = toDateObj(b.created_at).getTime();
        return bd >= wStart.getTime() && bd < wEnd.getTime();
      });
      const wQuotes = raw.allQuotations.filter((q) => {
        const qd = toDateObj(q.created_at).getTime();
        return qd >= wStart.getTime() && qd < wEnd.getTime();
      });
      const vol = wBookings.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
      weeklyTrends.push({
        month: `W${6 - i}`,
        bookingsCount: wBookings.length,
        quotationsCount: wQuotes.length,
        volume: vol,
      });
    }

    const yearlyTrends: Array<{ month: string; bookingsCount: number; quotationsCount: number; volume: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const targetYear = currentYear - i;
      const yBookings = raw.allBookings.filter((b) => toDateObj(b.created_at).getFullYear() === targetYear);
      const yQuotes = raw.allQuotations.filter((q) => toDateObj(q.created_at).getFullYear() === targetYear);
      const vol = yBookings.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
      yearlyTrends.push({
        month: String(targetYear),
        bookingsCount: yBookings.length,
        quotationsCount: yQuotes.length,
        volume: vol,
      });
    }

    const periodTrends = {
      DAILY: dailyTrends,
      WEEKLY: weeklyTrends,
      MONTHLY: monthlyTrends,
      YEARLY: yearlyTrends,
    };

    const periodTelemetry = {
      DAILY: {
        volume: todayVolume,
        sales: todaySales,
        label: APPLICATION_CONSTANTS.DASHBOARD.TODAY_S_VOLUME,
        sub: APPLICATION_CONSTANTS.DASHBOARD.TODAY_S_BOOKINGS,
      },
      WEEKLY: {
        volume: weekVolume,
        sales: weekSales,
        label: APPLICATION_CONSTANTS.DASHBOARD.WEEKLY_VOLUME,
        sub: APPLICATION_CONSTANTS.DASHBOARD.WEEKLY_BOOKINGS,
      },
      MONTHLY: {
        volume: currentMonthVolume,
        sales: currentMonthSales,
        label: APPLICATION_CONSTANTS.DASHBOARD.CURRENT_MONTH_VOLUME,
        sub: APPLICATION_CONSTANTS.DASHBOARD.ACTIVE_MONTH_SALES,
      },
      YEARLY: {
        volume: yearVolume,
        sales: yearSales,
        label: APPLICATION_CONSTANTS.DASHBOARD.ANNUAL_VOLUME,
        sub: APPLICATION_CONSTANTS.DASHBOARD.ANNUAL_CLOSED_DEALS,
      },
    };

    const customerMap = new Map(raw.customers.map((c) => [c.id, c.name]));
    const requestMap = new Map(raw.requests.map((r) => [r.id, r.title]));

    const recentOrders = raw.latestBookings.map((b) => ({
      id: String(b.id ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
      bookingNumber: String(b.booking_number || b.id || APPLICATION_CONSTANTS.DASHBOARD.EMPTY),
      customerName: customerMap.get(b.customer_id) || APPLICATION_CONSTANTS.DASHBOARD.CUSTOMER,
      serviceTitle: (b.service_request_id && requestMap.get(b.service_request_id)) || APPLICATION_CONSTANTS.DASHBOARD.SERVICE_ORDER,
      totalAmount: Number(b.total_amount || 0),
      status: b.status || APPLICATION_CONSTANTS.DASHBOARD.CONFIRMED,
      createdAt: toIsoString(b.created_at),
    }));

    const auditEvents: Array<{
      id: string;
      type: string;
      title: string;
      message: string;
      createdAt: string;
    }> = [];

    raw.notifications.forEach((n) => {
      auditEvents.push({
        id: `notif-${n.id}`,
        type: n.type || APPLICATION_CONSTANTS.DASHBOARD.SYSTEM,
        title: n.title || APPLICATION_CONSTANTS.DASHBOARD.SYSTEM_NOTIFICATION,
        message: n.message || APPLICATION_CONSTANTS.DASHBOARD.PLATFORM_SYSTEM_EVENT_RECORDED,
        createdAt: toIsoString(n.created_at),
      });
    });

    raw.latestBookings.forEach((b) => {
      const cName = customerMap.get(b.customer_id) || APPLICATION_CONSTANTS.DASHBOARD.CUSTOMER;
      const sTitle = (b.service_request_id && requestMap.get(b.service_request_id)) || APPLICATION_CONSTANTS.DASHBOARD.SERVICE_ORDER;
      const isCompleted = b.status === APPLICATION_CONSTANTS.DASHBOARD.COMPLETED;
      const isInProgress = ([APPLICATION_CONSTANTS.DASHBOARD.IN_PROGRESS, APPLICATION_CONSTANTS.DASHBOARD.EN_ROUTE, APPLICATION_CONSTANTS.DASHBOARD.INSPECTION] as readonly string[]).includes(String(b.status ?? APPLICATION_CONSTANTS.DASHBOARD.EMPTY));
      const title = isCompleted ? APPLICATION_CONSTANTS.DASHBOARD.ORDER_COMPLETED : isInProgress ? APPLICATION_CONSTANTS.DASHBOARD.SERVICE_PROGRESS : APPLICATION_CONSTANTS.DASHBOARD.ORDER_CONFIRMED;
      auditEvents.push({
        id: `bk-${b.id}`,
        type: APPLICATION_CONSTANTS.DASHBOARD.BOOKING,
        title,
        message: `${cName} booked "${sTitle}" (₹${Number(b.total_amount || 0).toLocaleString(APPLICATION_CONSTANTS.DASHBOARD.EN_IN)})`,
        createdAt: toIsoString(b.updated_at || b.created_at),
      });
    });

    const sortedQuotes = [...raw.allQuotations].sort(
      (a, b) => new Date(toDateObj(b.created_at)).getTime() - new Date(toDateObj(a.created_at)).getTime()
    ).slice(0, 4);

    sortedQuotes.forEach((q) => {
      auditEvents.push({
        id: `qt-${q.id}`,
        type: APPLICATION_CONSTANTS.DASHBOARD.QUOTATION,
        title: APPLICATION_CONSTANTS.DASHBOARD.DEAL_ADDED,
        message: `Provider submitted quotation of ₹${Number(q.amount || 0).toLocaleString(APPLICATION_CONSTANTS.DASHBOARD.EN_IN)}`,
        createdAt: toIsoString(q.created_at),
      });
    });

    const sortedReqs = [...raw.allRequests].sort(
      (a, b) => new Date(toDateObj(b.created_at)).getTime() - new Date(toDateObj(a.created_at)).getTime()
    ).slice(0, 4);

    sortedReqs.forEach((r) => {
      auditEvents.push({
        id: `rq-${r.id}`,
        type: APPLICATION_CONSTANTS.DASHBOARD.REQUEST,
        title: APPLICATION_CONSTANTS.DASHBOARD.REQUEST_PUBLISHED,
        message: `Requirement "${r.title}" published by customer`,
        createdAt: toIsoString(r.created_at),
      });
    });

    const pendingDocs = raw.providerProfiles.filter((p) => p.kyc_status === APPLICATION_CONSTANTS.DASHBOARD.PENDING).slice(0, 3);
    pendingDocs.forEach((p, idx) => {
      auditEvents.push({
        id: `kyc-${p.id || idx}`,
        type: APPLICATION_CONSTANTS.DASHBOARD.KYC,
        title: APPLICATION_CONSTANTS.DASHBOARD.KYC_AUDIT_QUEUED,
        message: APPLICATION_CONSTANTS.DASHBOARD.PROVIDER_PROFILE_SUBMITTED_VERIFICATION_CREDENTI,
        createdAt: toIsoString(p.updated_at || p.created_at || new Date()),
      });
    });

    auditEvents.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      kpis: {
        totalCustomers,
        totalProviders,
        verifiedProviders,
        pendingVerifications,
        activeRequests,
        totalQuotations: raw.allQuotations.length,
        activeBookings,
        openInvestigations: raw.openInvestigations,
        totalVolume,
        currentMonthVolume,
        currentMonthSales,
      },
      monthlyTrends,
      periodTrends,
      periodTelemetry,
      recentOrders,
      recentActivity: auditEvents.slice(0, 10),
      operationalHealth: {
        dbStatus: APPLICATION_CONSTANTS.DASHBOARD.HEALTHY,
        redisStatus: APPLICATION_CONSTANTS.DASHBOARD.CONNECTED,
        uptimeSeconds: Math.floor(process.uptime()),
      },
    };
  }
}
