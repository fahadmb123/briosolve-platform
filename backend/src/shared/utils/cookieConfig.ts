import { CookieOptions } from "express";
import { envConfig } from "../config/env.config";

export const accessTokenCookie: CookieOptions = {
    httpOnly: true,
    secure: envConfig.isProduction,
    sameSite: envConfig.isProduction ? "none" : "lax",
    maxAge: envConfig.ACCESS_TOKEN_COOKIE_MAX_AGE_MS,
    path: "/"
};

export const refreshTokenCookie: CookieOptions = {
    httpOnly: true,
    secure: envConfig.isProduction,
    sameSite: envConfig.isProduction ? "none" : "lax",
    maxAge: envConfig.REFRESH_TOKEN_COOKIE_MAX_AGE_MS,
    path: "/api/auth"
};

export const clearAccessTokenCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: envConfig.isProduction,
    sameSite: envConfig.isProduction ? "none" : "lax",
    path: "/"
};

export const clearRefreshTokenCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: envConfig.isProduction,
    sameSite: envConfig.isProduction ? "none" : "lax",
    path: "/api/auth"
};

export const registrationCookie: CookieOptions = {
    httpOnly: true,
    secure: envConfig.isProduction,
    sameSite: envConfig.isProduction ? "none" : "lax",
    maxAge: envConfig.REGISTRATION_COOKIE_MAX_AGE_MS,
    path: "/"
};
