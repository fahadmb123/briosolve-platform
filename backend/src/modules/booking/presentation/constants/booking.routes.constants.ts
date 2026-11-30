export const BOOKING_ROUTES = {
    ADMIN_BOOKINGS: "/admin",
    ADMIN_UPDATE_STATUS: "/admin/:id/status",
    CUSTOMER_BOOKINGS: "/customer",
    PROVIDER_BOOKINGS: "/provider",
    BOOKING_BY_ID: "/:id",
    UPDATE_STATUS: "/:id/status",
    MISMATCH_REPORT: "/:id/mismatch-report",
    MISMATCH_RESOLVE: "/:id/mismatch-resolve"
} as const;
