# TD-webhook-001 - Technical Design for Webhook Dead-Letter Handling

## Metadata

- Design ID: TD-webhook-001
- Spec ID: SPEC-webhook-001
- Owner: Backend Team
- Status: Partially Implemented (as-built + gap)
- Created: 2026-05-18
- Updated: 2026-05-18

## Architecture Context

Webhook delivery retries are implemented via queue (when enabled) with backoff and attempts. Final failure handling currently emits error hooks/logs but does not persist first-class dead-letter state.

## Existing Components Reused

- `src/modules/queue/processors/webhook.processor.ts`
- `src/modules/webhook/webhook.service.ts`
- `src/modules/audit/*`
- Existing hook manager (`webhook:error` semantics)

## Implemented Design by Area

- `src/modules/webhook/webhook.service.ts`:
  - Matches events, builds payload with idempotency/delivery IDs, and dispatches via queue or direct HTTP.
  - Emits hooks for before/queued/delivered/error.
- `src/modules/queue/processors/webhook.processor.ts`:
  - Handles queued delivery attempts and final-attempt error behavior.
- `src/modules/webhook/webhook.controller.ts`:
  - Implements webhook CRUD and test endpoint.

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

- Webhook definitions are persisted.
- Attempt/failure context exists in runtime job metadata and logs.
- Dedicated dead-letter persistence schema is not currently implemented.

## API / Contract Changes

- Existing webhook CRUD/test contracts are implemented.
- Dead-letter query/filter and dedicated hook event are pending backlog work.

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

## Gap Design Delta (Pending)

- Add dead-letter persistence model for terminal failures.
- Expose dead-letter listing/filter API.
- Emit dedicated `webhook:dead-letter` hook with stable payload contract.
