import { Router } from "express";
import { RootRouterDependencies } from "./types/root-router-dependencies";

export function createRootRouter(route: RootRouterDependencies) {
    const router = Router();

    router.use("/auth", route.authRoutes);
    router.use("/user", route.userRoutes);
    router.use("/customer", route.customerRoutes);
    router.use("/provider/service", route.providerServiceRoutes);
    router.use("/provider/verification", route.verificationRoutes);
    router.use("/provider", route.providerRoutes);
    router.use("/verification", route.verificationRoutes);
    router.use("/service", route.serviceRoutes);
    router.use("/category", route.categoryRoutes);
    router.use("/reactivation", route.reactivationRoutes);
    router.use("/notification", route.notificationRoutes);
    router.use("/service-request", route.serviceRequestRoutes);
    router.use("/chat", route.chatRoutes);
    router.use("/communication", route.communicationRoutes);
    router.use("/quotation", route.quotationRoutes);
    router.use("/payment", route.paymentRoutes)
    router.use("/booking", route.bookingRoutes)
    router.use("/wallet", route.walletRoutes)
    router.use("/support", route.supportRoutes);
    router.use("/dashboard", route.dashboardRoutes);
    router.use("/reviews", route.reviewRoutes);
    router.use("/ai", route.aiRoutes);
    router.use("/subscription", route.subscriptionRoutes);

    return router;
}
