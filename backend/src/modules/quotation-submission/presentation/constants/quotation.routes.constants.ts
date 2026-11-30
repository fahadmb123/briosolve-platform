export const QUOTATION_ROUTES = {
    ROOT: "/",
    MY: "/my",
    BY_SERVICE_REQUEST: "/request/:serviceRequestId",
    ACCEPT: "/:id/accept",
    REJECT: "/:id/reject",
    BY_ID: "/:id"
} as const;
