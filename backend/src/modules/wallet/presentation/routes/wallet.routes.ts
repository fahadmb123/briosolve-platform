import { Router } from "express";
import { authMiddleware } from "../../../../shared/middlewares/auth.middleware";
import { WalletRouteDependencies } from "../types/wallet.route.dependencies";
import { WALLET_ROUTES } from "../constants/wallet.routes.constants";

export function buildWalletRoute(dependencies: WalletRouteDependencies): Router {
    const router = Router()

    router.get(WALLET_ROUTES.ME, authMiddleware, dependencies.wallet.getMyWallet);

    return router;
}
