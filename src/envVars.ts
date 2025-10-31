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

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}
export const DATABASE_URL = databaseUrl;

export const REDIS_HOST = process.env.REDIS_HOST ?? "127.0.0.1";
export const REDIS_PORT = parseNumber(process.env.REDIS_PORT, 6379) ?? 6379;
export const REDIS_USERNAME = process.env.REDIS_USERNAME;
export const REDIS_PASSWORD = process.env.REDIS_PASSWORD;
export const REDIS_DB = parseNumber(process.env.REDIS_DB);
export const REDIS_USE_TLS = process.env.REDIS_TLS === "true";
