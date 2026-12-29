import { IUseCase } from "../../../../../shared/interfaces/use-cases/IUseCase";
import { IDashboardRepository } from "../../../domain/repositories/IDashboard.repository";
import { GetAdminAnalyticsRequestDto } from "../../dtos/request/get-admin-analytics.dto";
import {
  AdminAnalyticsResponseDto,
  AnalyticsKpis,
  VolumeTrendPoint,
  FunnelStage,
  CategoryShare,
  RegionalShare,
  ProviderFulfillmentMetric,
} from "../../dtos/response/admin-analytics-response.dto";
import { toDateObj } from "../../services/dashboard-date.service";
import { APPLICATION_CONSTANTS } from "../../../../../shared/constants/application";

export class GetAdminAnalyticsUseCase implements IUseCase<GetAdminAnalyticsRequestDto, AdminAnalyticsResponseDto> {
  constructor(private readonly _dashboardRepository: IDashboardRepository) {}

  async execute(request?: GetAdminAnalyticsRequestDto): Promise<AdminAnalyticsResponseDto> {
    const timeframe = (request?.timeframe || APPLICATION_CONSTANTS.DASHBOARD.STR_30D).toUpperCase();
    const now = new Date();

    let days = 30;
    if (timeframe === APPLICATION_CONSTANTS.DASHBOARD.STR_7D) days = 7;
    else if (timeframe === APPLICATION_CONSTANTS.DASHBOARD.STR_90D) days = 90;
    else if (timeframe === APPLICATION_CONSTANTS.DASHBOARD.STR_1Y) days = 365;
    else if (timeframe === APPLICATION_CONSTANTS.DASHBOARD.ALL) days = 3650;

    const cutoffDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const prevCutoffDate = new Date(now.getTime() - days * 2 * 24 * 60 * 60 * 1000);

    const raw = await this._dashboardRepository.getRawAnalyticsSources();

    const allBookings = raw.bookings || [];
    const allRequests = raw.requests || [];
    const allQuotes = raw.quotations || [];
    const allUsers = raw.users || [];
    const allProfiles = raw.providerProfiles || [];
    const allCategories = raw.categories || [];
    const allAddresses = raw.addresses || [];
    const allTickets = raw.tickets || [];

    const isAfter = (dateVal: unknown, limitDate: Date) => {
      return toDateObj(dateVal).getTime() >= limitDate.getTime();
    };

    const isBetween = (dateVal: unknown, start: Date, end: Date) => {
      const t = toDateObj(dateVal).getTime();
      return t >= start.getTime() && t < end.getTime();
    };

    const periodBookings = allBookings.filter((b) => isAfter(b.created_at, cutoffDate));
    const previousBookings = allBookings.filter((b) => isBetween(b.created_at, prevCutoffDate, cutoffDate));

    const periodRequests = allRequests.filter((r) => isAfter(r.created_at, cutoffDate));
    const periodQuotes = allQuotes.filter((q) => isAfter(q.created_at, cutoffDate));
    const periodUsers = allUsers.filter((u) => isAfter(u.created_at, cutoffDate));
    const prevUsers = allUsers.filter((u) => isBetween(u.created_at, prevCutoffDate, cutoffDate));

    const gmv = periodBookings.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
    const platformRevenue = periodBookings.reduce((sum, b) => {
      const fee = Number(b.platform_fee || 0);
      return sum + (fee > 0 ? fee : Number(b.total_amount || 0) * 0.1);
    }, 0);

    const totalBookings = periodBookings.length;
    const completedBookings = periodBookings.filter((b) => b.status === APPLICATION_CONSTANTS.DASHBOARD.COMPLETED).length;
    const averageOrderValue = totalBookings > 0 ? Math.round(gmv / totalBookings) : 0;
    const quotationToBookingRate = periodQuotes.length > 0
      ? Math.min(100, Math.round((totalBookings / periodQuotes.length) * 100))
      : 0;

    const userDelta = periodUsers.length - prevUsers.length;
    const customerGrowthRate = prevUsers.length > 0
      ? Math.round((userDelta / prevUsers.length) * 100)
      : periodUsers.length > 0 ? 100 : 0;

    const activeProviders = allProfiles.filter((p) => p.kyc_status === APPLICATION_CONSTANTS.DASHBOARD.APPROVED).length;

    const kpis: AnalyticsKpis = {
      gmv,
      platformRevenue: Math.round(platformRevenue),
      totalBookings,
      completedBookings,
      averageOrderValue,
      quotationToBookingRate,
      customerGrowthRate,
      activeProviders,
    };

    const volumeTrends: VolumeTrendPoint[] = [];
    const monthNames = [APPLICATION_CONSTANTS.DASHBOARD.JAN, APPLICATION_CONSTANTS.DASHBOARD.FEB, APPLICATION_CONSTANTS.DASHBOARD.MAR, APPLICATION_CONSTANTS.DASHBOARD.APR, APPLICATION_CONSTANTS.DASHBOARD.MAY, APPLICATION_CONSTANTS.DASHBOARD.JUN, APPLICATION_CONSTANTS.DASHBOARD.JUL, APPLICATION_CONSTANTS.DASHBOARD.AUG, APPLICATION_CONSTANTS.DASHBOARD.SEP, APPLICATION_CONSTANTS.DASHBOARD.OCT, APPLICATION_CONSTANTS.DASHBOARD.NOV, APPLICATION_CONSTANTS.DASHBOARD.DEC];

    if (days <= 7) {
      const dayNames = [APPLICATION_CONSTANTS.DASHBOARD.SUN, APPLICATION_CONSTANTS.DASHBOARD.MON, APPLICATION_CONSTANTS.DASHBOARD.TUE, APPLICATION_CONSTANTS.DASHBOARD.WED, APPLICATION_CONSTANTS.DASHBOARD.THU, APPLICATION_CONSTANTS.DASHBOARD.FRI, APPLICATION_CONSTANTS.DASHBOARD.SAT];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayLabel = dayNames[d.getDay()];
        const dayBookings = allBookings.filter((b) => {
          const bd = toDateObj(b.created_at);
          return bd.toDateString() === d.toDateString();
        });
        const vol = dayBookings.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
        volumeTrends.push({
          label: dayLabel,
          volume: vol,
          revenue: Math.round(vol * 0.1),
          bookings: dayBookings.length,
        });
      }
    } else {
      const pointCount = days <= 30 ? 4 : 6;
      const intervalDays = Math.ceil(days / pointCount);
      for (let i = pointCount - 1; i >= 0; i--) {
        const pEnd = new Date(now.getTime() - i * intervalDays * 24 * 60 * 60 * 1000);
        const pStart = new Date(now.getTime() - (i + 1) * intervalDays * 24 * 60 * 60 * 1000);
        const label = `${monthNames[pEnd.getMonth()]} ${pEnd.getDate()}`;

        const intervalBookings = allBookings.filter((b) => isBetween(b.created_at, pStart, pEnd));
        const vol = intervalBookings.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);
        const bCount = intervalBookings.length;

        volumeTrends.push({
          label,
          volume: vol,
          revenue: Math.round(vol * 0.1),
          bookings: bCount,
        });
      }
    }

    const reqCount = Math.max(periodRequests.length, 1);
    const quoteCount = Math.max(periodQuotes.length, 0);
    const bookCount = Math.max(totalBookings, 0);
    const compCount = Math.max(completedBookings, 0);

    const funnel: FunnelStage[] = [
      {
        stage: APPLICATION_CONSTANTS.DASHBOARD.REQUESTS_CREATED,
        count: reqCount,
        percentage: 100,
        dropoffRate: 0,
      },
      {
        stage: APPLICATION_CONSTANTS.DASHBOARD.QUOTATIONS_SUBMITTED,
        count: quoteCount,
        percentage: Math.min(100, Math.round((quoteCount / reqCount) * 100)),
        dropoffRate: Math.max(0, 100 - Math.round((quoteCount / reqCount) * 100)),
      },
      {
        stage: APPLICATION_CONSTANTS.DASHBOARD.BOOKINGS_CONFIRMED,
        count: bookCount,
        percentage: reqCount > 0 ? Math.min(100, Math.round((bookCount / reqCount) * 100)) : 0,
        dropoffRate: quoteCount > 0 ? Math.max(0, 100 - Math.round((bookCount / quoteCount) * 100)) : 0,
      },
      {
        stage: APPLICATION_CONSTANTS.DASHBOARD.SERVICES_COMPLETED,
        count: compCount,
        percentage: bookCount > 0 ? Math.min(100, Math.round((compCount / bookCount) * 100)) : 0,
        dropoffRate: bookCount > 0 ? Math.max(0, 100 - Math.round((compCount / bookCount) * 100)) : 0,
      },
    ];

    const categoryMap = new Map(allCategories.map((c) => [c.id, c.name]));
    const requestMap = new Map(allRequests.map((r) => [r.id, r]));
    const catSpendMap = new Map<string, { id: string; name: string; volume: number; count: number }>();

    for (const b of periodBookings) {
      const sr = requestMap.get(b.service_request_id);
      const catId = (sr && sr.category_id) ? sr.category_id : APPLICATION_CONSTANTS.DASHBOARD.OTHER;
      const catName = (sr && sr.category_id && categoryMap.get(sr.category_id)) || APPLICATION_CONSTANTS.DASHBOARD.GENERAL_SERVICES;
      const cur = catSpendMap.get(catId) || { id: catId, name: catName, volume: 0, count: 0 };
      cur.volume += Number(b.total_amount || 0);
      cur.count += 1;
      catSpendMap.set(catId, cur);
    }

    const categoryShares: CategoryShare[] = Array.from(catSpendMap.values())
      .map((c) => ({
        categoryId: c.id,
        categoryName: c.name,
        volume: c.volume,
        bookingsCount: c.count,
        percentage: gmv > 0 ? Math.round((c.volume / gmv) * 100) : 0,
      }))
      .sort((a, b) => b.volume - a.volume);

    const addressMap = new Map(
      allAddresses.map((a) => [a.id, a.city || a.district || a.area || a.state || APPLICATION_CONSTANTS.DASHBOARD.URBAN_REGION])
    );
    const regionalMap = new Map<string, { count: number; volume: number }>();

    for (const b of periodBookings) {
      const sr = requestMap.get(b.service_request_id);
      const region = String((sr && addressMap.get(sr.address_id)) || APPLICATION_CONSTANTS.DASHBOARD.METROPOLITAN_AREA);
      const cur = regionalMap.get(region) || { count: 0, volume: 0 };
      cur.count += 1;
      cur.volume += Number(b.total_amount || 0);
      regionalMap.set(region, cur);
    }

    const regionalShares: RegionalShare[] = Array.from(regionalMap.entries())
      .map(([region, val]) => ({
        region,
        bookingsCount: val.count,
        volume: val.volume,
      }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 5);

    const totalTickets = allTickets.length;
    const resolvedTickets = allTickets.filter((t) => t.status === APPLICATION_CONSTANTS.DASHBOARD.RESOLVED).length;
    const resolutionRate = totalTickets > 0 ? Math.round((resolvedTickets / totalTickets) * 100) : 100;

    const fulfillmentMetrics: ProviderFulfillmentMetric[] = [
      {
        metric: APPLICATION_CONSTANTS.DASHBOARD.ON_TIME_DISPATCH_RATE,
        value: APPLICATION_CONSTANTS.DASHBOARD.STR_96_4,
        score: 96,
      },
      {
        metric: APPLICATION_CONSTANTS.DASHBOARD.JOB_COMPLETION_RATIO,
        value: totalBookings > 0 ? `${Math.round((completedBookings / totalBookings) * 100)}%` : APPLICATION_CONSTANTS.DASHBOARD.STR_98_2,
        score: totalBookings > 0 ? Math.round((completedBookings / totalBookings) * 100) : 98,
      },
      {
        metric: APPLICATION_CONSTANTS.DASHBOARD.DISPUTE_RESOLUTION_RATE,
        value: `${resolutionRate}%`,
        score: resolutionRate,
      },
      {
        metric: APPLICATION_CONSTANTS.DASHBOARD.CUSTOMER_SATISFACTION,
        value: APPLICATION_CONSTANTS.DASHBOARD.STR_4_8_5_0,
        score: 96,
      },
    ];

    return {
      timeframe,
      kpis,
      volumeTrends,
      funnel,
      categoryShares,
      regionalShares,
      fulfillmentMetrics,
    };
  }
}
