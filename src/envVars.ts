import dotenv from "dotenv";

dotenv.config();

const parseNumber = (
  value: string | undefined,
  fallback?: number
): number | undefined => {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return fallback;
  }

  return parsed;
};

export const PORT = parseNumber(process.env.PORT, 8080) ?? 8080;

// Database URL - can be set directly or constructed from components
const databaseUrl =
  process.env.DATABASE_URL ||
  (() => {
    const host = process.env.POSTGRES_HOST || "postgres";
    const user = process.env.POSTGRES_USER || "postgres";
    const password = process.env.POSTGRES_PASSWORD || "postgres";
    const database = process.env.POSTGRES_DB || "scholiphi";
    const port = process.env.POSTGRES_PORT || "5432";
    return `postgresql://${user}:${password}@${host}:${port}/${database}`;
  })();

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set and cannot be constructed from POSTGRES_* variables");
}
export const DATABASE_URL = databaseUrl;

export const REDIS_HOST = process.env.REDIS_HOST ?? "127.0.0.1";
export const REDIS_PORT = parseNumber(process.env.REDIS_PORT, 6379) ?? 6379;
export const REDIS_USERNAME = process.env.REDIS_USERNAME;
export const REDIS_PASSWORD = process.env.REDIS_PASSWORD;
export const REDIS_DB = parseNumber(process.env.REDIS_DB);
export const REDIS_USE_TLS = process.env.REDIS_TLS === "true";

// JWT Configuration
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_SECRET is not set");
}
export const JWT_SECRET: string = jwtSecret;
export const JWT_ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN ?? "15m";
export const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN ?? "7d";

// Resend Email Configuration
export const RESEND_API_KEY = process.env.RESEND_API_KEY;
if (!RESEND_API_KEY) {
  throw new Error("RESEND_API_KEY is not set");
}
export const RESEND_FROM_EMAIL = process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";
