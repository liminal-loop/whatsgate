/* eslint-disable @typescript-eslint/no-unsafe-assignment */
jest.mock('archiver', () => ({ create: jest.fn() }));
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Response } from 'supertest';
import { App } from 'supertest/types';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer, StartedRedisContainer } from '@testcontainers/redis';

describe('Critical REST flows (e2e, db+redis testcontainers)', () => {
  let app: INestApplication<App>;
  let postgresContainer: StartedPostgreSqlContainer;
  let redisContainer: StartedRedisContainer;
  let rawApiKey: string;

  beforeAll(async () => {
    process.env.TESTCONTAINERS_RYUK_DISABLED = 'true';
    postgresContainer = await new PostgreSqlContainer('postgres:16-alpine').start();
    redisContainer = await new RedisContainer('redis:7-alpine').start();

    process.env.DATABASE_HOST = postgresContainer.getHost();
    process.env.DATABASE_PORT = String(postgresContainer.getPort());
    process.env.DATABASE_NAME = postgresContainer.getDatabase();
    process.env.DATABASE_USERNAME = postgresContainer.getUsername();
    process.env.DATABASE_PASSWORD = postgresContainer.getPassword();
    process.env.DATABASE_SYNCHRONIZE = 'true';
    process.env.REDIS_ENABLED = 'true';
    process.env.REDIS_HOST = redisContainer.getHost();
    process.env.REDIS_PORT = String(redisContainer.getPort());
    process.env.QUEUE_ENABLED = 'false';

    const dbHost = process.env.DATABASE_HOST ?? '';
    if (!['localhost', '127.0.0.1', '::1'].includes(dbHost)) {
      throw new Error(`E2E safety: DATABASE_HOST "${dbHost}" is not a loopback address`);
    }

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AppModule } = require('../src/app.module') as {
      AppModule: unknown;
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule as never],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();

    const keyPath = join(process.cwd(), 'data', '.api-key');
    if (!existsSync(keyPath)) {
      throw new Error('data/.api-key not found; API key seed step did not write the key file');
    }

    rawApiKey = readFileSync(keyPath, 'utf8').trim();
    if (!rawApiKey) {
      throw new Error('data/.api-key is empty');
    }
  }, 180000);

  afterAll(async () => {
    if (app) {
      try {
        await app.close();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!message.includes('DataSource element')) {
          throw error;
        }
      }
    }
    if (redisContainer) {
      await redisContainer.stop();
    }
    if (postgresContainer) {
      await postgresContainer.stop();
    }
  });

  it('validates health endpoint on fully wired infrastructure', async () => {
    const response: Response = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(response.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        timestamp: expect.any(String),
      }),
    );
  });

  it('validates default seeded API key', async () => {
    const validateResponse: Response = await request(app.getHttpServer())
      .post('/api/auth/validate')
      .set('X-API-Key', rawApiKey)
      .expect(200);

    expect(validateResponse.body).toEqual(
      expect.objectContaining({
        valid: true,
      }),
    );
  });

  it('validates infra status with seeded API key', async () => {
    const infraResponse: Response = await request(app.getHttpServer())
      .get('/api/infra/status')
      .set('X-API-Key', rawApiKey)
      .expect(200);

    expect(infraResponse.body).toEqual(
      expect.objectContaining({
        database: expect.objectContaining({ connected: true }),
        redis: expect.objectContaining({ enabled: true, connected: true }),
      }),
    );
  });
});
