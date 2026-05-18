# SPEC-webhook-001 - Webhook Dead-Letter Handling and Retry Observability

## Metadata

- Spec ID: SPEC-webhook-001
- Title: Webhook dead-letter handling and retry observability
- Owner: Backend Team
- Status: Partially Implemented (gap identified)
- Created: 2026-05-18
- Updated: 2026-05-18
- Related Requirement IDs: FR-WH-003, FR-WH-005, FR-WH-009, NFR-SE-006, NFR-MT-006

## Problem Statement

Webhook delivery retries and observability are implemented, but a first-class dead-letter persistence model and query API are not currently exposed.

## Business Value

- Faster incident triage for webhook failures.
- Reduced silent delivery loss.
- Better operational confidence for production integrations.

## Scope (As-Built + Gap)

### In Scope

- Retry delivery with queue and backoff when queue mode is enabled.
- Emit hook events and structured logs for delivery success/failure.
- Include idempotency key and delivery ID in payload/headers.
- Provide webhook test delivery and CRUD.

### Out of Scope (Current)

- First-class persisted dead-letter entity/status.
- Dead-letter query/filter endpoint.
- Automatic replay scheduler and UI.

## User Stories

- As an operator, I want to identify permanently failed webhook deliveries so I can retry or fix target systems.
- As an integrator, I want detailed retry metadata so I can diagnose failures quickly.

## Functional Requirements (Current State)

- FR-WH-NEW-001: Not implemented.
- FR-WH-NEW-002: Partially implemented through logs/job metadata, not persisted dead-letter store.
- FR-WH-NEW-003: Not implemented.
- FR-WH-NEW-004: Not implemented as dedicated hook name; `webhook:error` exists.
- FR-WH-NEW-005: Implemented.

## Non-Functional Requirements

- NFR-WH-NEW-001: No regression in current webhook throughput for successful paths.
- NFR-WH-NEW-002: Dead-letter transitions must be idempotent.
- NFR-WH-NEW-003: Logs must include `deliveryId`, `webhookId`, and attempt metadata.

## Security and Privacy Requirements

- SEC-WH-001: Do not log webhook secrets or credential headers.
- SEC-WH-002: Preserve existing auth and rate limiting for delivery-query endpoints.
- SEC-WH-003: Preserve audit trail for all final failures.

## Data and Persistence Notes

- Entity changes: Extend webhook delivery status and metadata fields.
- Synchronize impact: Additive nullable fields only for v1 compatibility.
- Rollback approach (v1, no migration default): Ignore new columns if rollback needed; no destructive column changes.

## API and Event Contract Changes

- Implemented REST: session-scoped webhook CRUD + test + global listing.
- Implemented hooks: `webhook:before`, `webhook:queued`, `webhook:delivered`, `webhook:error`, legacy `webhook:after`.
- Backward compatibility: existing webhook payload shape retained with idempotency/delivery metadata.

## Observability

- Log final failures at error level with structured metadata.
- Emit metric candidate: `webhook_dead_letter_total` (future metrics phase).
- Correlate by `deliveryId` and `sessionId`.

## Current Gap Backlog

- Add dedicated dead-letter persistence model for terminal failures.
- Add dead-letter listing/filter API contract.
- Add explicit `webhook:dead-letter` hook event and acceptance tests.

## Source References

- `src/modules/webhook/webhook.service.ts`
- `src/modules/queue/processors/webhook.processor.ts`
- `src/modules/webhook/webhook.controller.ts`
- `src/modules/webhook/webhook.service.spec.ts`
