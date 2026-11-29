import { Request, Response, NextFunction } from "express";
import { createGetMySubscriptionUseCase } from "../../modules/subscription/infrastructure/composition/useCases";

export const requireSubscriptionFeature = (featureCode: string) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = req.user;

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required"
                });
            }

            if (user.role === "ADMIN") {
                return next();
            }

            const getMySubscriptionUseCase = createGetMySubscriptionUseCase();
            const sub = await getMySubscriptionUseCase.execute({
                userId: user.userId,
                userRole: user.role
            });

            req.subscription = sub;

            const feature = sub.features.find((f) => f.code === featureCode);
            const isEnabled = feature && feature.value !== "false" && feature.value !== "0" && feature.value !== "";

            if (!isEnabled) {
                return res.status(403).json({
                    success: false,
                    code: "UPGRADE_REQUIRED",
                    message: `Upgrade required: '${featureCode}' is not available on your current plan`,
                    feature: featureCode,
                    currentTier: sub.tier
                });
            }

            next();
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: "Internal server error during subscription verification"
            });
        }
    };
};

export const attachSubscription = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user;
        if (user && user.role !== "ADMIN") {
            const getMySubscriptionUseCase = createGetMySubscriptionUseCase();
            req.subscription = await getMySubscriptionUseCase.execute({
                userId: user.userId,
                userRole: user.role
            });
        }
        next();
    } catch {
        next();
    }
};
