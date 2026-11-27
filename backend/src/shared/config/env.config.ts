import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
    PORT: z.string().default("5000"),
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    DIRECT_URL: z.string().optional(),
    REDIS_URL: z.string().optional(),
    JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
    JWT_ACCESS_SECRET: z.string().optional(),
    JWT_REFRESH_SECRET: z.string().optional(),
    ACCESS_TOKEN_EXPIRATION: z.string().default("15m"),
    REFRESH_TOKEN_EXPIRATION: z.string().default("7d"),
    ACCESS_TOKEN_COOKIE_MAX_AGE_MS: z.coerce.number().default(15 * 60 * 1000),
    REFRESH_TOKEN_COOKIE_MAX_AGE_MS: z.coerce.number().default(7 * 24 * 60 * 60 * 1000),
    REGISTRATION_COOKIE_MAX_AGE_MS: z.coerce.number().default(10 * 60 * 1000),
    CORS_ORIGIN: z.string().default("http://localhost:5173"),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional(),
    LIVEKIT_URL: z.string().optional(),
    LIVEKIT_API_KEY: z.string().optional(),
    LIVEKIT_API_SECRET: z.string().optional(),
    RAZORPAY_KEY_ID: z.string().optional(),
    RAZORPAY_KEY_SECRET: z.string().optional(),
    GROQ_API_KEY: z.string().optional(),
    GROQ_MODEL: z.string().optional(),
    GROQ_FALLBACK_MODEL: z.string().optional(),
    GEMINI_API_KEY: z.string().optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error("Environment configuration validation failed:", parsedEnv.error.format());
    throw new Error("Invalid application environment configuration");
}

const rawConfig = parsedEnv.data;

export const envConfig = {
    ...rawConfig,
    JWT_ACCESS_SECRET: rawConfig.JWT_ACCESS_SECRET || rawConfig.JWT_SECRET,
    JWT_REFRESH_SECRET: rawConfig.JWT_REFRESH_SECRET || rawConfig.JWT_SECRET,
    LOG_LEVEL: rawConfig.LOG_LEVEL || (rawConfig.NODE_ENV === "production" ? "info" : "debug"),
    LIVEKIT_URL: rawConfig.LIVEKIT_URL || process.env.LIVEKIT_URL || "",
    LIVEKIT_API_KEY: rawConfig.LIVEKIT_API_KEY || process.env.LIVEKIT_API_KEY || "",
    LIVEKIT_API_SECRET: rawConfig.LIVEKIT_API_SECRET || process.env.LIVEKIT_API_SECRET || "",
    RAZORPAY_KEY_ID: rawConfig.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || "",
    RAZORPAY_KEY_SECRET: rawConfig.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET || "",
    GROQ_API_KEY: rawConfig.GROQ_API_KEY || process.env.GROQ_API_KEY || "",
    GROQ_MODEL: rawConfig.GROQ_MODEL || process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    GROQ_FALLBACK_MODEL: rawConfig.GROQ_FALLBACK_MODEL || process.env.GROQ_FALLBACK_MODEL || "llama-3.1-8b-instant",
    GEMINI_API_KEY: rawConfig.GEMINI_API_KEY || process.env.GEMINI_API_KEY || "",
    isProduction: rawConfig.NODE_ENV === "production"
};

export type EnvConfig = typeof envConfig;
