import { DataSource } from 'typeorm';
import { ApiKey } from '../../../src/modules/auth/entities/api-key.entity';
import { buildMainDbProbeOptions, seedApiKeyProbe } from './db-probe';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';

describe('PostgreSQL integration (testcontainers)', () => {
  let container: StartedPostgreSqlContainer;
  let dataSource: DataSource;

  it('rejects non-loopback hosts for destructive probe options', () => {
    expect(() =>
      buildMainDbProbeOptions({
        host: 'db.internal',
        port: 5432,
        database: 'test',
        username: 'postgres',
        password: 'postgres',
      }),
    ).toThrow('Refusing dropSchema=true for non-loopback database host');
  });

  beforeAll(async () => {
    process.env.TESTCONTAINERS_RYUK_DISABLED = 'true';
    container = await new PostgreSqlContainer('postgres:16-alpine').start();

    dataSource = new DataSource(
      buildMainDbProbeOptions({
        host: container.getHost(),
        port: container.getPort(),
        database: container.getDatabase(),
        username: container.getUsername(),
        password: container.getPassword(),
      }),
    );

    await dataSource.initialize();
  }, 120000);

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
    if (container) {
      await container.stop();
    }
  });

  it('persists and retrieves ApiKey records', async () => {
    const repository = dataSource.getRepository(ApiKey);

    await seedApiKeyProbe(repository, 'Integration Admin', 'owa_k1_integrationseed_1234567890abcdef');

    const persisted = await repository.findOneOrFail({
      where: { name: 'Integration Admin' },
    });

    expect(persisted.id).toBeDefined();
    expect(persisted.keyPrefix).toBe('owa_k1_integ');
    expect(persisted.usageCount).toBe(0);
  });
});
