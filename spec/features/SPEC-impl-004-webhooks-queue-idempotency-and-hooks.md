# SPEC-impl-004 - Webhooks, Queue Dispatch, Idempotency and Hook Pipeline (Implemented)

## Metadata

- Spec ID: SPEC-impl-004
- Title: Session webhooks with queue-aware dispatch and idempotency
- Status: Implemented
- Type: Reverse-engineered from source
- Last Verified Against Source: 2026-05-18

## Summary

Webhook delivery is implemented per session with CRUD, test delivery, optional queue-backed dispatch, idempotency and delivery IDs, signature support, and plugin hook integration.

## Source of Truth

- `src/modules/webhook/webhook.controller.ts`
- `src/modules/webhook/webhooks-list.controller.ts`
- `src/modules/webhook/webhook.service.ts`
- `src/modules/queue/processors/webhook.processor.ts`
- `src/modules/webhook/utils/idempotency.util.ts`

## Implemented API Surface

- `POST /sessions/:sessionId/webhooks`
- `GET /sessions/:sessionId/webhooks`
- `GET /sessions/:sessionId/webhooks/:id`
- `PUT /sessions/:sessionId/webhooks/:id`
- `POST /sessions/:sessionId/webhooks/:id/test`
- `DELETE /sessions/:sessionId/webhooks/:id`
- `GET /webhooks`

## Implemented Behavior

- Webhook definitions include URL, events, optional secret, headers, active flag, and retry count.
- Dispatch filters only active webhooks matching event (or wildcard `*`).
- Payload includes idempotency key and per-delivery unique delivery ID.
- HMAC signature header is generated when secret is configured.
- Queue mode (`queue.enabled=true`) enqueues jobs with exponential backoff and retry attempts.
- Non-queue mode performs direct HTTP delivery with timeout and retry metadata headers.
- Hook manager integration points include: `webhook:before`, `webhook:queued`, `webhook:delivered`, `webhook:error`, and legacy `webhook:after`.

## Reliability Characteristics

- Idempotency and delivery IDs are included in headers and payload.
- Queue and non-queue paths both produce structured logs.
- Queue enqueue errors trigger error hooks and are logged.

## Known Constraints

- Dead-letter queue semantics are not formalized as a first-class API resource in current implementation.
- `fetch`-based outbound delivery relies on network reachability and configured timeout.
