import { createHash } from 'crypto';
import { DataSourceOptions, Repository } from 'typeorm';
import { ApiKey, ApiKeyRole } from '../../../src/modules/auth/entities/api-key.entity';

export type PostgresProbeConnection = {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
};

export function buildMainDbProbeOptions(conn: PostgresProbeConnection): DataSourceOptions {
  if (!['localhost', '127.0.0.1', '::1'].includes(conn.host)) {
    throw new Error(`Refusing dropSchema=true for non-loopback database host: ${conn.host}`);
  }

  return {
    type: 'postgres',
    host: conn.host,
    port: conn.port,
    database: conn.database,
    username: conn.username,
    password: conn.password,
    entities: [ApiKey],
    synchronize: true,
    dropSchema: true,
  };
}

export async function seedApiKeyProbe(repository: Repository<ApiKey>, name: string, rawKey: string): Promise<ApiKey> {
  const keyHash = createHash('sha256').update(rawKey).digest('hex');

  const entity = repository.create({
    name,
    keyHash,
    keyPrefix: rawKey.slice(0, 12),
    role: ApiKeyRole.ADMIN,
  });

  return repository.save(entity);
}
