import express from "express";
import path from "node:path";
import cors from "cors";
import cookieParser from "cookie-parser";
import { envConfig } from "../shared/config/env.config";
import { requestLogger } from "../shared/middlewares/request-logger";
import helmet from "helmet";

export function createApp() {
    const app = express();

    app.set("trust proxy", 1);

    app.use(helmet());

    app.use(cors({
        origin: envConfig.CORS_ORIGIN,
        credentials: true,
    }));

    app.use(requestLogger);
    app.use(express.json({ limit: "50mb" }));
    app.use(express.urlencoded({ limit: "50mb", extended: true }));
    app.use(cookieParser());

    app.use(
        "/uploads",
        express.static(path.join(process.cwd(), "public", "uploads")),
    );

    return app;
}
