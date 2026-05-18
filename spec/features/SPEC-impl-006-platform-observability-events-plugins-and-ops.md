# SPEC-impl-006 - Platform Ops, Events, Plugins, Settings, Stats and Health (Implemented)

## Metadata

- Spec ID: SPEC-impl-006
- Title: Operational and observability platform capabilities
- Status: Implemented
- Type: Reverse-engineered from source
- Last Verified Against Source: 2026-05-18

## Summary

WhatsGate includes operational APIs for infrastructure inspection/config export/import/storage migration, Socket.IO real-time events gateway, plugin management, runtime settings, statistics, audit listing, and health probes.

## Source of Truth

- `src/modules/infra/infra.controller.ts`
- `src/modules/events/events.gateway.ts`
- `src/modules/plugins/plugins.controller.ts`
- `src/modules/settings/settings.controller.ts`
- `src/modules/stats/stats.controller.ts`
- `src/modules/health/health.controller.ts`
- `src/modules/audit/audit.controller.ts`

## Implemented API Surface (Highlights)

- Infra:
  - `GET /infra/status`
  - `GET /infra/engines`
  - `GET /infra/engines/current`
  - `PUT /infra/config`
  - `POST /infra/restart`
  - `GET /infra/health`
  - `GET /infra/export-data`
  - `POST /infra/import-data`
  - `GET /infra/storage/files/count`
  - `GET /infra/storage/export`
  - `POST /infra/storage/import`
- Events WebSocket namespace: `/events` with subscribe/unsubscribe/ping message protocol.
- Plugins:
  - list/get/enable/disable/config update/health check.
- Settings:
  - get/update runtime settings snapshot.
- Stats:
  - overview/messages/session statistics.
- Health:
  - `/health`, `/health/live`, `/health/ready`.

## Implemented Behavior

- Infrastructure status aggregates DB, Redis, queue, storage, and engine config visibility.
- Config save endpoint writes generated environment configuration file under data directory.
- Data export/import supports sessions, webhooks, messages, and message batches.
- Storage export/import uses tar archive streams and path safety checks.
- Events gateway authenticates socket clients with API keys and supports room-based filtering by session/event.
- Event emission includes session status, QR, inbound message, outbound message, and ack events.

## Security Characteristics

- Infra mutating endpoints require admin role; read endpoints typically require operator role.
- Public health endpoints are explicitly marked public.
- WebSocket connection requires valid API key header/query.

## Known Constraints

- Settings controller stores updates in memory and does not persist all values to permanent storage.
- Some infra tasks (export/import/storage operations) can be long-running and rely on local filesystem availability.
- WebSocket CORS is currently permissive (`origin: *`) and should be restricted for hardened deployments.
