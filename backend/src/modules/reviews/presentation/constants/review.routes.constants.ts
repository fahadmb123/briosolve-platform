export const REVIEW_ROUTES = {
    ROOT: "/",
    MY: "/my",
    ADMIN: "/admin",
    BY_BOOKING: "/booking/:bookingId",
    BY_PROVIDER: "/provider/:providerId",
    REPLY: "/:id/reply",
    REPORT: "/:id/report",
    MODERATE: "/:id/moderate"
} as const;
