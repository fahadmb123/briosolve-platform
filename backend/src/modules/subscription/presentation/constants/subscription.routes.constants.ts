export const SUBSCRIPTION_ROUTES = {
    PLANS: "/plans",
    ME: "/me",
    INVOICES: "/invoices",
    SUBSCRIBE_FREE: "/subscribe-free",
    CREATE_ORDER: "/create-order",
    VERIFY_PAYMENT: "/verify-payment",
    ADMIN_PLANS: "/admin/plans",
    ADMIN_PLAN_BY_ID: "/admin/plans/:id",
    ADMIN_SUBSCRIBERS: "/admin/subscribers",
    ADMIN_SUBSCRIBER_CANCEL: "/admin/subscribers/:id/cancel",
    ADMIN_SUBSCRIBER_EXTEND: "/admin/subscribers/:id/extend",
    ADMIN_TRANSACTIONS: "/admin/transactions"
} as const;
