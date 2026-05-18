/* eslint-disable @typescript-eslint/no-unsafe-assignment */
jest.mock('archiver', () => ({ create: jest.fn() }));
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Response } from 'supertest';
import { App } from 'supertest/types';
import { createHmac } from 'crypto';
import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { AddressInfo } from 'net';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer, StartedRedisContainer } from '@testcontainers/redis';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message, MessageDirection, MessageStatus } from '../src/modules/message/entities/message.entity';

type ApiKeyCreateResponse = {
  id: string;
  apiKey: string;
};

type SessionResponse = {
  id: string;
  name: string;
  status: string;
};

type WebhookResponse = {
  id: string;
  url: string;
  sessionId: string;
  active: boolean;
  events: string[];
};

type AuditListResponse = {
  data: Array<{
    action: string;
    sessionId: string | null;
    sessionName?: string | null;
    metadata: { sessionId?: string; sessionName?: string } | null;
  }>;
  total: number;
};

describe('Critical REST flows (e2e, db+redis testcontainers)', () => {
  let app: INestApplication<App>;
  let postgresContainer: StartedPostgreSqlContainer;
  let redisContainer: StartedRedisContainer;
  let messageRepository: Repository<Message>;
  let rawApiKey: string;
  let operatorApiKey: string;
  let scopedApiKey: string;
  let viewerApiKey: string;
  let sessionA: SessionResponse;
  let sessionB: SessionResponse;
  let webhookId: string;
  let mockWebhookServer: Server | null = null;
  let mockWebhookUrl = '';
  let mockWebhookDeliveries: Array<{ headers: Record<string, string>; body: Record<string, unknown> }> = [];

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

    messageRepository = app.get<Repository<Message>>(getRepositoryToken(Message, 'data'));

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
    if (mockWebhookServer) {
      await new Promise<void>(resolve => {
        mockWebhookServer?.close(() => resolve());
      });
    }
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

  it('enforces API key auth boundary for valid, invalid, and revoked keys', async () => {
    const createOperatorKeyResponse: Response = await request(app.getHttpServer())
      .post('/api/auth/api-keys')
      .set('X-API-Key', rawApiKey)
      .send({
        name: 'critical-operator-key',
        role: 'operator',
      })
      .expect(201);

    const createdOperatorKey = createOperatorKeyResponse.body as ApiKeyCreateResponse;
    operatorApiKey = createdOperatorKey.apiKey;

    await request(app.getHttpServer()).get('/api/sessions').set('X-API-Key', operatorApiKey).expect(200);

    await request(app.getHttpServer())
      .get('/api/sessions')
      .set('X-API-Key', 'owa_k1_invalid_invalid_invalid_invalid_invalid_invalid_invalid_invalid')
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/auth/api-keys/${createdOperatorKey.id}/revoke`)
      .set('X-API-Key', rawApiKey)
      .expect(201);

    await request(app.getHttpServer()).get('/api/sessions').set('X-API-Key', operatorApiKey).expect(401);

    const recreateOperatorKeyResponse: Response = await request(app.getHttpServer())
      .post('/api/auth/api-keys')
      .set('X-API-Key', rawApiKey)
      .send({
        name: 'critical-operator-key-recreated',
        role: 'operator',
      })
      .expect(201);

    operatorApiKey = (recreateOperatorKeyResponse.body as ApiKeyCreateResponse).apiKey;
  });

  it('covers session lifecycle create/list/get/conflict/delete', async () => {
    const createSessionAResponse: Response = await request(app.getHttpServer())
      .post('/api/sessions')
      .set('X-API-Key', operatorApiKey)
      .send({ name: 'critical-flow-session-a' })
      .expect(201);

    sessionA = createSessionAResponse.body as SessionResponse;

    const createSessionBResponse: Response = await request(app.getHttpServer())
      .post('/api/sessions')
      .set('X-API-Key', operatorApiKey)
      .send({ name: 'critical-flow-session-b' })
      .expect(201);

    sessionB = createSessionBResponse.body as SessionResponse;

    const listResponse: Response = await request(app.getHttpServer())
      .get('/api/sessions')
      .set('X-API-Key', operatorApiKey)
      .expect(200);

    const sessions = listResponse.body as SessionResponse[];
    expect(sessions.map(s => s.id)).toEqual(expect.arrayContaining([sessionA.id, sessionB.id]));

    const getByIdResponse: Response = await request(app.getHttpServer())
      .get(`/api/sessions/${sessionA.id}`)
      .set('X-API-Key', operatorApiKey)
      .expect(200);

    expect(getByIdResponse.body).toEqual(
      expect.objectContaining({
        id: sessionA.id,
        name: 'critical-flow-session-a',
      }),
    );

    await request(app.getHttpServer())
      .post('/api/sessions')
      .set('X-API-Key', operatorApiKey)
      .send({ name: 'critical-flow-session-a' })
      .expect(409);

    const createTempDeleteSessionResponse: Response = await request(app.getHttpServer())
      .post('/api/sessions')
      .set('X-API-Key', operatorApiKey)
      .send({ name: 'critical-flow-session-delete' })
      .expect(201);

    const tempDeleteSession = createTempDeleteSessionResponse.body as SessionResponse;

    await request(app.getHttpServer())
      .delete(`/api/sessions/${tempDeleteSession.id}`)
      .set('X-API-Key', operatorApiKey)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/api/sessions/${tempDeleteSession.id}`)
      .set('X-API-Key', operatorApiKey)
      .expect(404);
  });

  it('enforces session-scoped API key restrictions', async () => {
    const createScopedKeyResponse: Response = await request(app.getHttpServer())
      .post('/api/auth/api-keys')
      .set('X-API-Key', rawApiKey)
      .send({
        name: 'critical-scoped-key',
        role: 'operator',
        allowedSessions: [sessionA.id],
      })
      .expect(201);

    scopedApiKey = (createScopedKeyResponse.body as ApiKeyCreateResponse).apiKey;

    await request(app.getHttpServer()).get(`/api/sessions/${sessionA.id}`).set('X-API-Key', scopedApiKey).expect(200);

    await request(app.getHttpServer()).get(`/api/sessions/${sessionB.id}`).set('X-API-Key', scopedApiKey).expect(401);

    await request(app.getHttpServer()).get('/api/audit').set('X-API-Key', scopedApiKey).expect(401);

    await request(app.getHttpServer())
      .get(`/api/audit?sessionId=${sessionB.id}`)
      .set('X-API-Key', scopedApiKey)
      .expect(401);

    await request(app.getHttpServer())
      .get(`/api/audit?sessionId=${sessionA.id}`)
      .set('X-API-Key', scopedApiKey)
      .expect(200);
  });

  it('covers webhook create/list/update/test-delivery/delete with mock receiver', async () => {
    mockWebhookDeliveries = [];
    mockWebhookServer = createServer((req: IncomingMessage, res: ServerResponse) => {
      const chunks: Uint8Array[] = [];
      let totalSize = 0;

      req.on('data', (chunk: Uint8Array) => {
        totalSize += chunk.length;
        if (totalSize > 1024 * 1024) {
          req.destroy(new Error('Webhook payload exceeded 1MB test limit'));
          return;
        }

        chunks.push(chunk);
      });

      req.on('error', () => {
        res.statusCode = 500;
        res.end();
      });

      req.on('end', () => {
        let parsedBody: Record<string, unknown>;
        try {
          parsedBody = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'invalid json' }));
          return;
        }

        const normalizedHeaders: Record<string, string> = {};
        Object.entries(req.headers).forEach(([key, value]) => {
          if (typeof value === 'string') {
            normalizedHeaders[key] = value;
          }
        });

        mockWebhookDeliveries.push({
          headers: normalizedHeaders,
          body: parsedBody,
        });

        res.statusCode = 202;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true }));
      });
    });

    await new Promise<void>(resolve => {
      mockWebhookServer?.listen(0, '127.0.0.1', () => resolve());
    });

    const mockWebhookPort = (mockWebhookServer.address() as AddressInfo).port;
    mockWebhookUrl = `http://127.0.0.1:${mockWebhookPort}/receive`;

    const createWebhookResponse: Response = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionA.id}/webhooks`)
      .set('X-API-Key', operatorApiKey)
      .send({
        url: mockWebhookUrl,
        events: ['message.received'],
        secret: 'critical-webhook-secret',
      })
      .expect(201);

    const createdWebhook = createWebhookResponse.body as WebhookResponse;
    webhookId = createdWebhook.id;

    const listWebhooksResponse: Response = await request(app.getHttpServer())
      .get(`/api/sessions/${sessionA.id}/webhooks`)
      .set('X-API-Key', operatorApiKey)
      .expect(200);

    const listedWebhooks = listWebhooksResponse.body as WebhookResponse[];
    expect(listedWebhooks.map(w => w.id)).toContain(webhookId);

    const updateWebhookResponse: Response = await request(app.getHttpServer())
      .put(`/api/sessions/${sessionA.id}/webhooks/${webhookId}`)
      .set('X-API-Key', operatorApiKey)
      .send({
        active: false,
        events: ['message.received', 'session.status'],
      })
      .expect(200);

    expect(updateWebhookResponse.body).toEqual(
      expect.objectContaining({
        id: webhookId,
        active: false,
        events: ['message.received', 'session.status'],
      }),
    );

    const testWebhookResponse: Response = await request(app.getHttpServer())
      .post(`/api/sessions/${sessionA.id}/webhooks/${webhookId}/test`)
      .set('X-API-Key', operatorApiKey)
      .expect(201);

    expect(testWebhookResponse.body).toEqual(
      expect.objectContaining({
        success: true,
        statusCode: 202,
      }),
    );

    expect(mockWebhookDeliveries.length).toBe(1);
    const [firstDelivery] = mockWebhookDeliveries;
    expect(firstDelivery.headers['x-whatsgate-event']).toBe('test');
    const expectedSignature = `sha256=${createHmac('sha256', 'critical-webhook-secret')
      .update(JSON.stringify(firstDelivery.body))
      .digest('hex')}`;
    expect(firstDelivery.headers['x-whatsgate-signature']).toBe(expectedSignature);
    expect(firstDelivery.body).toEqual(
      expect.objectContaining({
        event: 'test',
        sessionId: sessionA.id,
      }),
    );

    await request(app.getHttpServer())
      .delete(`/api/sessions/${sessionA.id}/webhooks/${webhookId}`)
      .set('X-API-Key', operatorApiKey)
      .expect(204);

    const listAfterDeleteResponse: Response = await request(app.getHttpServer())
      .get(`/api/sessions/${sessionA.id}/webhooks`)
      .set('X-API-Key', operatorApiKey)
      .expect(200);

    expect((listAfterDeleteResponse.body as WebhookResponse[]).map(w => w.id)).not.toContain(webhookId);
  });

  it('covers stats, audit trail, and settings role boundary with deterministic fixtures', async () => {
    await messageRepository.save([
      messageRepository.create({
        sessionId: sessionA.id,
        chatId: 'chat-critical-1',
        from: '11111@c.us',
        to: '22222@c.us',
        body: 'hello outgoing sent',
        direction: MessageDirection.OUTGOING,
        status: MessageStatus.SENT,
        type: 'text',
      }),
      messageRepository.create({
        sessionId: sessionA.id,
        chatId: 'chat-critical-1',
        from: '22222@c.us',
        to: '11111@c.us',
        body: 'hello incoming',
        direction: MessageDirection.INCOMING,
        status: MessageStatus.DELIVERED,
        type: 'text',
      }),
      messageRepository.create({
        sessionId: sessionB.id,
        chatId: 'chat-critical-2',
        from: '33333@c.us',
        to: '44444@c.us',
        body: 'failed outgoing',
        direction: MessageDirection.OUTGOING,
        status: MessageStatus.FAILED,
        type: 'text',
      }),
    ]);

    const statsResponse: Response = await request(app.getHttpServer())
      .get('/api/stats/overview')
      .set('X-API-Key', operatorApiKey)
      .expect(200);

    expect(statsResponse.body).toEqual(
      expect.objectContaining({
        sessions: expect.objectContaining({
          total: expect.any(Number),
        }),
        messages: expect.objectContaining({
          sent: 2,
          received: 1,
          failed: 1,
        }),
      }),
    );

    await request(app.getHttpServer())
      .delete(`/api/sessions/${sessionB.id}`)
      .set('X-API-Key', operatorApiKey)
      .expect(204);

    const auditResponse: Response = await request(app.getHttpServer())
      .get(`/api/audit?action=session_deleted&sessionId=${sessionB.id}`)
      .set('X-API-Key', operatorApiKey)
      .expect(200);

    const auditBody = auditResponse.body as AuditListResponse;
    expect(auditBody.total).toBeGreaterThan(0);
    expect(auditBody.data[0]).toEqual(
      expect.objectContaining({
        action: 'session_deleted',
        sessionId: sessionB.id,
        sessionName: 'critical-flow-session-b',
      }),
    );

    const createViewerKeyResponse: Response = await request(app.getHttpServer())
      .post('/api/auth/api-keys')
      .set('X-API-Key', rawApiKey)
      .send({
        name: 'critical-viewer-key',
        role: 'viewer',
      })
      .expect(201);

    viewerApiKey = (createViewerKeyResponse.body as ApiKeyCreateResponse).apiKey;

    await request(app.getHttpServer()).get('/api/settings').set('X-API-Key', viewerApiKey).expect(200);

    await request(app.getHttpServer())
      .put('/api/settings')
      .set('X-API-Key', viewerApiKey)
      .send({
        api: {
          rateLimit: 123,
        },
      })
      .expect(403);
  });
});
