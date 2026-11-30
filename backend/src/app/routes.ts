import { Router } from "express";
import { RootRouterDependencies } from "./types/root-router-dependencies";
import { ROOT_ROUTES } from "./constants/root.routes.constants";

export function createRootRouter(route: RootRouterDependencies) {
    const router = Router();

    router.use(ROOT_ROUTES.AUTH, route.authRoutes);
    router.use(ROOT_ROUTES.USER, route.userRoutes);
    router.use(ROOT_ROUTES.CUSTOMER, route.customerRoutes);
    router.use(ROOT_ROUTES.PROVIDER_SERVICE, route.providerServiceRoutes);
    router.use(ROOT_ROUTES.PROVIDER_VERIFICATION, route.verificationRoutes);
    router.use(ROOT_ROUTES.PROVIDER, route.providerRoutes);
    router.use(ROOT_ROUTES.VERIFICATION, route.verificationRoutes);
    router.use(ROOT_ROUTES.SERVICE, route.serviceRoutes);
    router.use(ROOT_ROUTES.CATEGORY, route.categoryRoutes);
    router.use(ROOT_ROUTES.REACTIVATION, route.reactivationRoutes);
    router.use(ROOT_ROUTES.NOTIFICATION, route.notificationRoutes);
    router.use(ROOT_ROUTES.SERVICE_REQUEST, route.serviceRequestRoutes);
    router.use(ROOT_ROUTES.CHAT, route.chatRoutes);
    router.use(ROOT_ROUTES.COMMUNICATION, route.communicationRoutes);
    router.use(ROOT_ROUTES.QUOTATION, route.quotationRoutes);
    router.use(ROOT_ROUTES.PAYMENT, route.paymentRoutes);
    router.use(ROOT_ROUTES.BOOKING, route.bookingRoutes);
    router.use(ROOT_ROUTES.WALLET, route.walletRoutes);
    router.use(ROOT_ROUTES.SUPPORT, route.supportRoutes);
    router.use(ROOT_ROUTES.DASHBOARD, route.dashboardRoutes);
    router.use(ROOT_ROUTES.REVIEWS, route.reviewRoutes);
    router.use(ROOT_ROUTES.AI, route.aiRoutes);
    router.use(ROOT_ROUTES.SUBSCRIPTION, route.subscriptionRoutes);

    return router;
}
