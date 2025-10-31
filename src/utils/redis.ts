import Redis, { RedisOptions } from 'ioredis'

import {
    REDIS_DB,
    REDIS_HOST,
    REDIS_PASSWORD,
    REDIS_PORT,
    REDIS_USERNAME,
    REDIS_USE_TLS,
} from '../envVars'

export class RedisProvider {
    private static instance: RedisProvider
    private readonly client: Redis

    private constructor() {
        const options: RedisOptions = {
            host: REDIS_HOST,
            port: REDIS_PORT,
            username: REDIS_USERNAME,
            password: REDIS_PASSWORD,
            db: REDIS_DB,
            tls: REDIS_USE_TLS ? {} : undefined,
        }

        this.client = new Redis(options)
    }

    public static getInstance(): RedisProvider {
        if (!RedisProvider.instance) {
            RedisProvider.instance = new RedisProvider()
        }
        return RedisProvider.instance
    }

    public getClient(): Redis {
        return this.client
    }
}
