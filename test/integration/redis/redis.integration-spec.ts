import Redis from 'ioredis';
import { buildRedisProbeKey, setGetDeleteProbe } from './redis-probe';
import { RedisContainer, StartedRedisContainer } from '@testcontainers/redis';

describe('Redis integration (testcontainers)', () => {
  let container: StartedRedisContainer;
  let redis: Redis;

  beforeAll(async () => {
    process.env.TESTCONTAINERS_RYUK_DISABLED = 'true';
    container = await new RedisContainer('redis:7-alpine').start();
    redis = new Redis({
      host: container.getHost(),
      port: container.getPort(),
      maxRetriesPerRequest: 1,
      lazyConnect: false,
    });
  }, 120000);

  afterAll(async () => {
    if (redis) {
      await redis.quit();
    }
    if (container) {
      await container.stop();
    }
  });

  it('performs set/get/delete operations', async () => {
    const result = await setGetDeleteProbe(redis, buildRedisProbeKey('cache', 'smoke'), 'ok');

    expect(result.before).toBe('ok');
    expect(result.after).toBeNull();
  });
});
