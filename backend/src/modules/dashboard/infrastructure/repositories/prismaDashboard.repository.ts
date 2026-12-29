import { db } from "../../../../shared/database/client";
import { IDashboardRepository, RawAuditLogSources, RawAnalyticsSources } from "../../domain/repositories/IDashboard.repository";
import { ProviderDashboardResponseDto } from "../../application/dtos/response/provider-dashboard-response.dto";
import { AdminDashboardResponseDto } from "../../application/dtos/response/admin-dashboard-response.dto";
import {
  DashboardMapper,
  ProviderDashboardRawData,
  AdminDashboardRawData,
} from "../../application/mappers/dashboard.mapper";
import { INFRASTRUCTURE_CONSTANTS } from "../../../../shared/constants/infrastructure";

export class PrismaDashboardRepository implements IDashboardRepository {
  async getProviderDashboardData(userId: string): Promise<ProviderDashboardResponseDto> {
    const raw = await this.fetchProviderRawData(userId);
    return DashboardMapper.toProviderDashboard(raw);
  }

  async getAdminDashboardData(): Promise<AdminDashboardResponseDto> {
    const raw = await this.fetchAdminRawData();
    return DashboardMapper.toAdminDashboard(raw);
  }

  async getRawAuditLogSources(): Promise<RawAuditLogSources> {
    let bookings: Record<string, unknown>[] = [];
    try {
      bookings = await db.orm.public.bookings.orderBy((b) => b.created_at.desc()).limit(100).all();
    } catch {
      bookings = [];
    }

    let requests: Record<string, unknown>[] = [];
    try {
      requests = await db.orm.public.service_requests.orderBy((r) => r.created_at.desc()).limit(100).all();
    } catch {
      requests = [];
    }

    let quotations: Record<string, unknown>[] = [];
    try {
      quotations = await db.orm.public.quotations.orderBy((q) => q.created_at.desc()).limit(100).all();
    } catch {
      quotations = [];
    }

    let tickets: Record<string, unknown>[] = [];
    try {
      tickets = await db.orm.public.support_tickets.orderBy((t) => t.created_at.desc()).limit(50).all();
    } catch {
      tickets = [];
    }

    let profiles: Record<string, unknown>[] = [];
    try {
      profiles = await db.orm.public.provider_profiles.limit(100).all();
    } catch {
      profiles = [];
    }

    let notifications: Record<string, unknown>[] = [];
    try {
      notifications = await db.orm.public.notifications.orderBy((n) => n.created_at.desc()).limit(50).all();
    } catch {
      notifications = [];
    }

    const customerIds = Array.from(new Set(bookings.map((b) => b.customer_id).filter(Boolean)));
    let customers: Record<string, unknown>[] = [];
    try {
      customers = customerIds.length
        ? await db.orm.public.users.where((u) => u.id.in(customerIds as never)).all()
        : [];
    } catch {
      customers = [];
    }

    return {
      bookings,
      requests,
      quotations,
      tickets,
      profiles,
      notifications,
      customers,
    };
  }

  async getRawAnalyticsSources(): Promise<RawAnalyticsSources> {
    return this.fetchAdminAnalyticsRawData();
  }

  private async fetchAdminAnalyticsRawData(): Promise<RawAnalyticsSources> {
    let users: Record<string, unknown>[] = [];
    try {
      users = await db.orm.public.users.all();
    } catch {
      users = [];
    }

    let providerProfiles: Record<string, unknown>[] = [];
    try {
      providerProfiles = await db.orm.public.provider_profiles.all();
    } catch {
      providerProfiles = [];
    }

    let requests: Record<string, unknown>[] = [];
    try {
      requests = await db.orm.public.service_requests.all();
    } catch {
      requests = [];
    }

    let quotations: Record<string, unknown>[] = [];
    try {
      quotations = await db.orm.public.quotations.all();
    } catch {
      quotations = [];
    }

    let bookings: Record<string, unknown>[] = [];
    try {
      bookings = await db.orm.public.bookings.all();
    } catch {
      bookings = [];
    }

    let categories: Record<string, unknown>[] = [];
    try {
      categories = await db.orm.public.categories.all();
    } catch {
      categories = [];
    }

    let addresses: Record<string, unknown>[] = [];
    try {
      addresses = await db.orm.public.addresses.all();
    } catch {
      addresses = [];
    }

    let tickets: Record<string, unknown>[] = [];
    try {
      tickets = await db.orm.public.support_tickets.all();
    } catch {
      tickets = [];
    }

    return {
      users,
      providerProfiles,
      requests,
      quotations,
      bookings,
      categories,
      addresses,
      tickets,
    };
  }

  private async fetchProviderRawData(userId: string): Promise<ProviderDashboardRawData> {
    const user = await db.orm.public.users.where({ id: userId as never }).first();
    const profile = await db.orm.public.provider_profiles
      .where({ user_id: userId as never })
      .first();

    if (!profile) {
      return {
        user,
        profile: null,
        allCategories: [],
        allBookings: [],
        allQuotations: [],
        availableRequests: [],
        customers: [],
        addresses: [],
        reqQuotes: [],
        notifications: [],
        bookingRequests: [],
        bookingCustomers: [],
        bookingAddresses: [],
      };
    }

    const allCategories = await db.orm.public.categories.all();

    const allBookings = await db.orm.public.bookings
      .where({ provider_id: profile.id as never })
      .orderBy((b) => b.created_at.desc())
      .all();

    const allQuotations = await db.orm.public.quotations
      .where({ provider_id: profile.id as never })
      .all();

    const availableRequests = await db.orm.public.service_requests
      .where((r) => r.status.in([INFRASTRUCTURE_CONSTANTS.DASHBOARD.PENDING, INFRASTRUCTURE_CONSTANTS.DASHBOARD.ACTIVE]))
      .orderBy((r) => r.created_at.desc())
      .limit(10)
      .all();

    const customerIds = Array.from(new Set(availableRequests.map((r) => r.customer_id)));
    const customers = customerIds.length
      ? await db.orm.public.users.where((u) => u.id.in(customerIds as never)).all()
      : [];

    const addressIds = Array.from(new Set(availableRequests.map((r) => r.address_id)));
    const addresses = addressIds.length
      ? await db.orm.public.addresses.where((a) => a.id.in(addressIds as never)).all()
      : [];

    const requestIds = availableRequests.map((r) => r.id);
    const reqQuotes = requestIds.length
      ? await db.orm.public.quotations.where((q) => q.service_request_id.in(requestIds as never)).all()
      : [];

    const notifications = await db.orm.public.notifications
      .where({ recipient_id: userId as never })
      .orderBy((n) => n.created_at.desc())
      .limit(5)
      .all();

    const acceptedBookings = allBookings.filter((b) =>
      ([INFRASTRUCTURE_CONSTANTS.DASHBOARD.CONFIRMED, INFRASTRUCTURE_CONSTANTS.DASHBOARD.EN_ROUTE, INFRASTRUCTURE_CONSTANTS.DASHBOARD.INSPECTION, INFRASTRUCTURE_CONSTANTS.DASHBOARD.IN_PROGRESS, INFRASTRUCTURE_CONSTANTS.DASHBOARD.PAYMENT_PENDING] as readonly string[]).includes(b.status)
    );

    const bookingRequestIds = Array.from(new Set(acceptedBookings.map((b) => b.service_request_id).filter(Boolean)));
    const bookingRequests = bookingRequestIds.length
      ? await db.orm.public.service_requests.where((r) => r.id.in(bookingRequestIds as never)).all()
      : [];

    const bookingCustomerIds = Array.from(new Set(acceptedBookings.map((b) => b.customer_id).filter(Boolean)));
    const bookingCustomers = bookingCustomerIds.length
      ? await db.orm.public.users.where((u) => u.id.in(bookingCustomerIds as never)).all()
      : [];

    const bookingAddressIds = Array.from(new Set(bookingRequests.map((r) => r.address_id).filter(Boolean)));
    const bookingAddresses = bookingAddressIds.length
      ? await db.orm.public.addresses.where((a) => a.id.in(bookingAddressIds as never)).all()
      : [];

    let reviews: Record<string, unknown>[] = [];
    try {
      reviews = await db.orm.public.reviews
        .where({ provider_id: profile.id as never, is_hidden: false })
        .select(INFRASTRUCTURE_CONSTANTS.DASHBOARD.RATING)
        .all();
    } catch {
      reviews = [];
    }

    return {
      user,
      profile,
      allCategories,
      allBookings,
      allQuotations,
      availableRequests,
      customers,
      addresses,
      reqQuotes,
      notifications,
      bookingRequests,
      bookingCustomers,
      bookingAddresses,
      reviews,
    };
  }

  private async fetchAdminRawData(): Promise<AdminDashboardRawData> {
    let allUsers: Record<string, unknown>[] = [];
    try {
      allUsers = await db.orm.public.users.all();
    } catch {
      allUsers = [];
    }

    let providerProfiles: Record<string, unknown>[] = [];
    try {
      providerProfiles = await db.orm.public.provider_profiles.all();
    } catch {
      providerProfiles = [];
    }

    let allRequests: Record<string, unknown>[] = [];
    try {
      allRequests = await db.orm.public.service_requests.all();
    } catch {
      allRequests = [];
    }

    let allQuotations: Record<string, unknown>[] = [];
    try {
      allQuotations = await db.orm.public.quotations.all();
    } catch {
      allQuotations = [];
    }

    let allBookings: Record<string, unknown>[] = [];
    try {
      allBookings = await db.orm.public.bookings.all();
    } catch {
      allBookings = [];
    }

    let openInvestigations = 0;
    try {
      const tickets = await db.orm.public.support_tickets
        .where((t) => t.status.in([INFRASTRUCTURE_CONSTANTS.DASHBOARD.OPEN, INFRASTRUCTURE_CONSTANTS.DASHBOARD.UNDER_REVIEW]))
        .all();
      openInvestigations = tickets.length;
    } catch {
      openInvestigations = 0;
    }

    let latestBookings: Record<string, unknown>[] = [];
    try {
      latestBookings = await db.orm.public.bookings
        .orderBy((b) => b.created_at.desc())
        .limit(6)
        .all();
    } catch {
      latestBookings = allBookings.slice(0, 6);
    }

    const customerIds = Array.from(new Set(latestBookings.map((b) => b.customer_id).filter(Boolean)));
    let customers: Record<string, unknown>[] = [];
    try {
      customers = customerIds.length
        ? await db.orm.public.users.where((u) => u.id.in(customerIds as never)).all()
        : [];
    } catch {
      customers = [];
    }

    const requestIds = Array.from(new Set(latestBookings.map((b) => b.service_request_id).filter(Boolean)));
    let requests: Record<string, unknown>[] = [];
    try {
      requests = requestIds.length
        ? await db.orm.public.service_requests.where((r) => r.id.in(requestIds as never)).all()
        : [];
    } catch {
      requests = [];
    }

    let notifications: Record<string, unknown>[] = [];
    try {
      notifications = await db.orm.public.notifications
        .orderBy((n) => n.created_at.desc())
        .limit(8)
        .all();
    } catch {
      notifications = [];
    }

    return {
      allUsers,
      providerProfiles,
      allRequests,
      allQuotations,
      allBookings,
      openInvestigations,
      latestBookings,
      customers,
      requests,
      notifications,
    };
  }
}
