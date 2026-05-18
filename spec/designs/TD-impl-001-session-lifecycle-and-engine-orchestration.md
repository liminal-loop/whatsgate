# TD-impl-001 - Session Lifecycle and Engine Orchestration (As-Built)

## Metadata

- Design ID: TD-impl-001
- Spec ID: SPEC-impl-001
- Status: Implemented
- Verified: 2026-05-18

## Design Overview

Session lifecycle is managed by `SessionService` with an in-memory engine map, persistence via TypeORM session entities, and event/hook callbacks for runtime state transitions.

## Key Components

- `SessionController`: CRUD/start/stop/qr/stats APIs.
- `SessionService`: engine init, reconnect scheduling, startup reset, message callback dispatch.
- `EventsGateway`: emits `session.status`, `session.qr`, and message events.
- `WebhookService`: receives message events for webhook fanout.

## Persistence and Runtime Model

- Persistent: session metadata/status in DB.
- Runtime: active engine instances in memory (`Map<sessionId, engine>`).
- On module init: active-like statuses reset to `disconnected`.

## Reliability Notes

- Reconnect attempts are tracked per session with configurable limits.
- Engine callbacks update status and timestamps.
