# TD-webhook-001 - Technical Design for Webhook Dead-Letter Handling

## Metadata

- Design ID: TD-webhook-001
- Spec ID: SPEC-webhook-001
- Owner: Backend Team
- Status: Draft
- Created: 2026-05-18
- Updated: 2026-05-18

## Architecture Context

Webhook delivery currently retries up to configured max attempts from queue workers. On final failure, error hooks are emitted, but dead-letter state is not formally modeled for downstream troubleshooting.

## Existing Components Reused

- `src/modules/queue/processors/webhook.processor.ts`
- `src/modules/webhook/webhook.service.ts`
- `src/modules/audit/*`
- Existing hook manager (`webhook:error` semantics)

## Proposed Changes by Area

- `src/modules/queue/processors/webhook.processor.ts`:
  - Add dead-letter transition on final failure.
  - Emit `webhook:dead-letter` hook payload.
- `src/modules/webhook/webhook.service.ts`:
  - Support querying dead-letter delivery status.
- `src/modules/webhook/entities/*`:
  - Extend delivery entity with dead-letter metadata fields.
- `src/modules/webhook/dto/*`:
  - Add optional filter/status enum values.

## Sequence Flow

```mermaid
sequenceDiagram
    participant Q as Queue Worker
    participant WS as WebhookService
    participant DB as PostgreSQL
    participant HM as HookManager

    Q->>WS: deliver(webhookPayload)
    WS-->>Q: failure(error)
    alt attempt < maxRetries
        Q->>DB: persist failed attempt metadata
        Q->>Q: requeue with backoff
    else attempt == maxRetries
        Q->>DB: set status=dead-letter + failure metadata
        Q->>HM: emit webhook:dead-letter
        Q->>HM: emit webhook:error
    end
```

## Data Model and Persistence

- Additive changes only:
  - `status` includes `dead-letter`.
  - `finalError` (nullable text).
  - `failedAt` (nullable timestamp).
  - `attempt` and `maxRetries` retained for reporting.
- Synchronize considerations:
  - Nullable/additive to avoid destructive schema operations in v1.
- Rollback:
  - Leave additive columns in place; stop writing dead-letter state.

## API / Contract Changes

- Delivery query endpoint adds optional status filter value `dead-letter`.
- Hook event `webhook:dead-letter` payload includes:
  - `webhookId`, `deliveryId`, `sessionId`, `attempt`, `maxRetries`, `error`.

## Failure Modes and Recovery

- DB write failure during dead-letter transition:
  - Log structured error and preserve original queue failure signal.
- Hook emission failure:
  - Do not block persistence of dead-letter state.

## Security Delta

- No auth scope broadening.
- Keep secret redaction in logs/events.
- Preserve audit logging for terminal delivery failures.

## Performance Impact

- One extra DB update on terminal failure path only.
- No changes to successful delivery path.

## Test Design Mapping

- Unit:
  - Processor marks dead-letter only on final attempt.
  - Non-final attempts remain retriable.
- Integration:
  - Delivery query filter returns dead-letter records.
- E2E:
  - Optional queue-enabled flow verifies terminal-failure visibility.

## Release Strategy

- Feature flag: not required.
- Rollout:
  1. Deploy additive schema changes (synchronize).
  2. Enable processor dead-letter transition logic.
  3. Observe logs/hooks for one release cycle.
