import 'reflect-metadata';
jest.mock('archiver', () => ({ create: jest.fn() }));
import { INestApplication, RequestMethod } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA, ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { PUBLIC_KEY } from '../src/modules/auth/decorators/auth.decorators';
import { AuditController } from '../src/modules/audit/audit.controller';
import { AuthValidateController } from '../src/modules/auth/auth-validate.controller';
import { AuthController } from '../src/modules/auth/auth.controller';
import { ChannelController } from '../src/modules/channel/channel.controller';
import { ContactController } from '../src/modules/contact/contact.controller';
import { GroupController } from '../src/modules/group/group.controller';
import { HealthController } from '../src/modules/health/health.controller';
import { InfraController } from '../src/modules/infra/infra.controller';
import { LabelController } from '../src/modules/label/label.controller';
import { MessageController } from '../src/modules/message/message.controller';
import { SessionController } from '../src/modules/session/session.controller';
import { SettingsController } from '../src/modules/settings/settings.controller';
import { StatsController } from '../src/modules/stats/stats.controller';
import { StatusController } from '../src/modules/status/status.controller';
import { WebhookController } from '../src/modules/webhook/webhook.controller';
import { WebhooksListController } from '../src/modules/webhook/webhooks-list.controller';

type RestOperationContract = {
  controller: string;
  handler: string;
  method: string;
  path: string;
  isPublic: boolean;
  hasBody: boolean;
  bodyTypes: string[];
};

const CONTROLLERS = [
  AuditController,
  AuthValidateController,
  AuthController,
  ChannelController,
  ContactController,
  GroupController,
  HealthController,
  InfraController,
  LabelController,
  MessageController,
  SessionController,
  SettingsController,
  StatsController,
  StatusController,
  WebhookController,
  WebhooksListController,
] as const;

function toArray(value?: string | string[]): string[] {
  if (!value) {
    return [''];
  }

  return Array.isArray(value) ? value : [value];
}

function normalizePath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }

  const normalized = trimmed.replace(/^\/+/, '').replace(/\/+$/, '').replace(/\/+/g, '/');

  return `/${normalized}`;
}

function combinePaths(controllerPath: string, methodPath: string): string {
  const c = normalizePath(controllerPath);
  const m = normalizePath(methodPath);

  const withoutRoot = [c, m].filter(p => p !== '/').map(p => p.slice(1));
  const combined = withoutRoot.length > 0 ? `/${withoutRoot.join('/')}` : '/';

  return `/api${combined === '/' ? '' : combined}`.replace(/\/+/g, '/');
}

function toOpenApiPath(path: string): string {
  return path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
}

function methodNameFromEnum(method: RequestMethod): string {
  switch (method) {
    case RequestMethod.GET:
      return 'get';
    case RequestMethod.POST:
      return 'post';
    case RequestMethod.PUT:
      return 'put';
    case RequestMethod.DELETE:
      return 'delete';
    case RequestMethod.PATCH:
      return 'patch';
    case RequestMethod.ALL:
      return 'all';
    case RequestMethod.OPTIONS:
      return 'options';
    case RequestMethod.HEAD:
      return 'head';
    default:
      return 'unknown';
  }
}

function discoverControllerContracts(): RestOperationContract[] {
  const routes: RestOperationContract[] = [];

  for (const controller of CONTROLLERS) {
    const controllerPaths = toArray(Reflect.getMetadata(PATH_METADATA, controller) as string | string[] | undefined);
    const classIsPublic = Boolean(Reflect.getMetadata(PUBLIC_KEY, controller) as boolean | undefined);

    const methodNames = Object.getOwnPropertyNames(controller.prototype).filter(name => name !== 'constructor');

    for (const methodName of methodNames) {
      const methodRef = controller.prototype[methodName] as object;
      const handler = methodRef as (...args: unknown[]) => unknown;
      const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod | undefined;
      if (method === undefined) {
        continue;
      }

      const handlerPaths = toArray(Reflect.getMetadata(PATH_METADATA, handler) as string | string[] | undefined);
      const isPublic = classIsPublic || Boolean(Reflect.getMetadata(PUBLIC_KEY, handler) as boolean | undefined);

      const routeArgs = (Reflect.getMetadata(ROUTE_ARGS_METADATA, methodRef) ?? {}) as Record<string, unknown>;

      const bodyParamIndices = Object.keys(routeArgs)
        .filter(key => /^3(?::|$)/.test(key))
        .map(key => {
          const parts = key.split(':');
          return Number(parts.length > 1 ? parts[1] : '-1');
        })
        .filter(idx => Number.isInteger(idx) && idx >= 0);

      const paramTypes =
        (Reflect.getMetadata('design:paramtypes', controller.prototype, methodName) as Array<
          new (...args: never[]) => unknown
        >) ?? [];

      const bodyTypes = Array.from(
        new Set(
          bodyParamIndices
            .map(idx => paramTypes[idx]?.name)
            .filter((name): name is string => typeof name === 'string' && name.length > 0),
        ),
      );

      for (const controllerPath of controllerPaths) {
        for (const handlerPath of handlerPaths) {
          routes.push({
            controller: controller.name,
            handler: methodName,
            method: methodNameFromEnum(method),
            path: toOpenApiPath(combinePaths(controllerPath, handlerPath)),
            isPublic,
            hasBody: bodyParamIndices.length > 0,
            bodyTypes,
          });
        }
      }
    }
  }

  return routes.sort((a, b) => `${a.path}#${a.method}`.localeCompare(`${b.path}#${b.method}`));
}

function openApiOperations(document: { paths?: Record<string, Record<string, { security?: unknown[] }>> }): string[] {
  const paths = document.paths ?? {};
  const operations: string[] = [];

  for (const [path, pathItem] of Object.entries(paths)) {
    for (const [method, op] of Object.entries(pathItem)) {
      if (['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(method) && op) {
        operations.push(`${method.toLowerCase()} ${path}`);
      }
    }
  }

  return operations.sort();
}

async function createContractTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    controllers: [...CONTROLLERS],
  })
    .useMocker(token => {
      if (token === ConfigService) {
        return {
          get: <T>(key: string, defaultValue?: T): T | undefined => {
            void key;
            return defaultValue;
          },
        };
      }

      return {};
    })
    .compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  await app.init();
  return app;
}

describe('REST API contract', () => {
  let app: INestApplication;

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('keeps a full, reviewed route contract snapshot for all REST operations', () => {
    const discovered = discoverControllerContracts();
    expect(discovered).toMatchSnapshot();
  });

  it('enforces DTO classes for every request body parameter', () => {
    const discovered = discoverControllerContracts();
    const inlineBodyViolations = discovered.filter(op => op.hasBody && op.bodyTypes.includes('Object'));

    expect(inlineBodyViolations).toEqual([]);
  });

  it('keeps OpenAPI routes in exact parity with implemented REST operations (100% coverage)', async () => {
    const discovered = discoverControllerContracts();

    app = await createContractTestApp();

    const swaggerConfig = new DocumentBuilder()
      .setTitle('WhatsGate API')
      .setDescription('Open Source WhatsApp API Gateway - Free, Self-Hosted HTTP API')
      .setVersion('0.0.1')
      .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'X-API-Key')
      .addSecurityRequirements('X-API-Key')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);

    const implemented = discovered.map(op => `${op.method} ${op.path}`).sort();
    const documented = openApiOperations(
      document as { paths?: Record<string, Record<string, { security?: unknown[] }>> },
    );

    expect(documented).toEqual(implemented);

    const coveragePercent = implemented.length === 0 ? 0 : Math.round((documented.length / implemented.length) * 100);
    expect(coveragePercent).toBe(100);
  });

  it('enforces API key security contract for all non-public REST operations', async () => {
    const discovered = discoverControllerContracts();

    app = await createContractTestApp();

    const swaggerConfig = new DocumentBuilder()
      .setTitle('WhatsGate API')
      .setDescription('Open Source WhatsApp API Gateway - Free, Self-Hosted HTTP API')
      .setVersion('0.0.1')
      .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'X-API-Key')
      .addSecurityRequirements('X-API-Key')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig) as {
      security?: Array<Record<string, unknown>>;
      paths?: Record<string, Record<string, { security?: Array<Record<string, unknown>> }>>;
    };

    const globalSecured = (document.security ?? []).some(sec => Object.prototype.hasOwnProperty.call(sec, 'X-API-Key'));
    expect(globalSecured).toBe(true);

    const insecureProtectedOps = discovered
      .filter(op => !op.isPublic)
      .filter(op => {
        const opDoc = document.paths?.[op.path]?.[op.method];
        if (!opDoc) {
          return true;
        }

        const opSecured = (opDoc.security ?? []).some(sec => Object.prototype.hasOwnProperty.call(sec, 'X-API-Key'));
        return !(opSecured || globalSecured);
      })
      .map(op => `${op.method.toUpperCase()} ${op.path}`);

    expect(insecureProtectedOps).toEqual([]);
  });
});
