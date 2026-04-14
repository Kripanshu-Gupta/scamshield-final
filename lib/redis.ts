import Redis from 'ioredis';

declare global {
  // eslint-disable-next-line no-var
  var _redisClient: Redis | undefined;
}

const redis =
  globalThis._redisClient ??
  new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis._redisClient = redis;
}

export default redis;
