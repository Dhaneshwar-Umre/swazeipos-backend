import {
    Injectable,
    OnModuleDestroy,
    OnModuleInit,
    Logger,
} from '@nestjs/common';

import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(RedisService.name);
    private redis: Redis;
    private isConnected = false;

    async onModuleInit() {
        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: Number(process.env.REDIS_PORT || 6379),
            lazyConnect: true,
            retryStrategy: () => null,
            enableOfflineQueue: false,
            maxRetriesPerRequest: 1,
        });

        this.redis.on('connect', () => {
            this.isConnected = true;
            this.logger.log('Redis connected successfully');
        });

        this.redis.on('ready', () => {
            this.isConnected = true;
        });

        this.redis.on('close', () => {
            this.isConnected = false;
        });

        this.redis.on('error', () => {
            this.isConnected = false;
        });

        try {
            await this.redis.connect();
        } catch {
            this.isConnected = false;
            this.logger.warn(
                'Redis unavailable. Using PostgreSQL without cache.',
            );
        }
    }

    async get(key: string): Promise<string | null> {
        if (!this.isConnected) return null;

        try {
            return await this.redis.get(key);
        } catch {
            return null;
        }
    }

    async set(
        key: string,
        value: string,
        ttl = 60,
    ): Promise<void> {
        if (!this.isConnected) return;

        try {
            await this.redis.set(key, value, 'EX', ttl);
        } catch {
            this.logger.warn('Redis cache write failed');
        }
    }

    async del(key: string): Promise<void> {
        if (!this.isConnected) return;

        try {
            await this.redis.del(key);
        } catch {
            this.logger.warn('Redis cache delete failed');
        }
    }

    async onModuleDestroy() {
        if (this.redis) {
            this.redis.disconnect();
        }
    }
}