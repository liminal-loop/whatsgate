import Redis from 'ioredis';

export function buildRedisProbeKey(scope: string, id: string): string {
  return `probe:${scope}:${id}`;
}

export async function setGetDeleteProbe(
  redis: Redis,
  key: string,
  value: string,
): Promise<{ before: string | null; after: string | null }> {
  await redis.set(key, value);
  const before = await redis.get(key);
  await redis.del(key);
  const after = await redis.get(key);

  return { before, after };
}
