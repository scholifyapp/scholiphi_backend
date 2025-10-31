import { RedisOptions } from "ioredis";

import {
  REDIS_DB,
  REDIS_HOST,
  REDIS_PASSWORD,
  REDIS_PORT,
  REDIS_USERNAME,
  REDIS_USE_TLS,
} from "../envVars";

export const bullMqConnection: RedisOptions = {
  host: REDIS_HOST,
  port: REDIS_PORT,
  username: REDIS_USERNAME,
  password: REDIS_PASSWORD,
  db: REDIS_DB,
  tls: REDIS_USE_TLS ? {} : undefined,
  maxRetriesPerRequest: null,
};

