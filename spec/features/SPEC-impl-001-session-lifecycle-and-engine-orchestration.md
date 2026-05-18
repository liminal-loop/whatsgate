# SPEC-impl-001 - Session Lifecycle and Engine Orchestration (Implemented)

## Metadata

- Spec ID: SPEC-impl-001
- Title: Session lifecycle and engine orchestration
- Status: Implemented
- Type: Reverse-engineered from source
- Last Verified Against Source: 2026-05-18

## Summary

WhatsGate implements multi-session lifecycle management with explicit create/start/stop/delete operations, QR retrieval, status tracking, reconnect behavior, and startup reset logic.

## Source of Truth

- `src/modules/session/session.controller.ts`
- `src/modules/session/session.service.ts`
- `src/modules/session/entities/session.entity.ts`
- `src/modules/events/events.gateway.ts`

## Implemented API Surface

- `POST /sessions`
- `GET /sessions`
- `GET /sessions/:id`
- `DELETE /sessions/:id`
- `POST /sessions/:id/start`
- `POST /sessions/:id/stop`
- `GET /sessions/:id/qr`
- `GET /sessions/:id/groups`
- `GET /sessions/stats/overview`

## Implemented Behavior

- Session names are unique; duplicate create returns conflict.
- Start operation initializes an engine instance and registers callbacks.
- Stop/delete operations destroy engine instances and clear reconnect timers.
- QR lifecycle is exposed through `GET /sessions/:id/qr` and event emission.
- On service startup, previously active statuses are reset to `disconnected`.
- Session hooks are emitted for created/starting/ready/disconnected/deleted events.

## Reliability Characteristics

- Reconnect state is tracked per session with max attempts and base delay from config.
- Last active timestamps are updated from message callbacks.
- Session stats endpoint reports counts by status and memory usage.

## Security and Access

- Mutating session endpoints require operator role.
- Read-only endpoints are available with valid API key unless marked public elsewhere.

## Known Constraints

- Engine availability is in-memory for active runtime; process restart requires re-starting sessions.
- Group retrieval endpoint depends on session being started.
