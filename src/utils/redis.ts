import Redis, { RedisOptions } from 'ioredis'

import {
    REDIS_DB,
    REDIS_HOST,
    REDIS_PASSWORD,
    REDIS_PORT,
    REDIS_USERNAME,
    REDIS_USE_TLS,
} from '../envVars'
import { consoleLog } from './consoleLog'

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
            enableReadyCheck: true,
            lazyConnect: false,
        }

        this.client = new Redis(options)
        
        this.client.on('error', (error) => {
            consoleLog(`Redis connection error: ${error.message}`, 'error');
        })
        
        this.client.on('connect', () => {
            consoleLog(`Redis connecting to ${REDIS_HOST}:${REDIS_PORT}`, 'info');
        })
        
        this.client.on('ready', () => {
            consoleLog(`Redis connected successfully to ${REDIS_HOST}:${REDIS_PORT}`, 'info');
        })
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
