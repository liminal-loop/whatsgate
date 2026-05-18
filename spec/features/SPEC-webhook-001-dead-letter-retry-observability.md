# SPEC-webhook-001 - Webhook Dead-Letter Handling and Retry Observability

## Metadata

- Spec ID: SPEC-webhook-001
- Title: Webhook dead-letter handling and retry observability
- Owner: Backend Team
- Status: Draft
- Created: 2026-05-18
- Updated: 2026-05-18
- Related Requirement IDs: FR-WH-003, FR-WH-005, FR-WH-009, NFR-SE-006, NFR-MT-006

## Problem Statement

Webhook retries currently stop after max attempts, but operators have limited visibility and no formal dead-letter handling workflow for failed deliveries.

## Business Value

- Faster incident triage for webhook failures.
- Reduced silent delivery loss.
- Better operational confidence for production integrations.

## Scope

### In Scope

- Persist explicit dead-letter state on final failed webhook attempts.
- Add query endpoint/filter support for dead-letter deliveries.
- Emit clear audit and hook events for final failure.
- Expose retry metadata (attempt, max retries, last error, last tried at).

### Out of Scope

- Automatic replay scheduler for dead-letter queue.
- Cross-session bulk replay UI.
- Changes to core webhook signature format.

## User Stories

- As an operator, I want to identify permanently failed webhook deliveries so I can retry or fix target systems.
- As an integrator, I want detailed retry metadata so I can diagnose failures quickly.

## Functional Requirements

- FR-WH-NEW-001: Mark delivery as `dead-letter` when final attempt fails.
- FR-WH-NEW-002: Store final failure metadata (`error`, `attempt`, `maxRetries`, `failedAt`).
- FR-WH-NEW-003: Include dead-letter filters in webhook delivery listing APIs.
- FR-WH-NEW-004: Emit `webhook:dead-letter` hook event on final failure.
- FR-WH-NEW-005: Preserve existing retry behavior for non-final attempts.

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

- REST: Delivery list endpoint may include `status=dead-letter` filter.
- Event hooks: Add `webhook:dead-letter` with delivery context.
- Backward compatibility: Existing endpoints and payload fields unchanged.

## Observability

- Log final failures at error level with structured metadata.
- Emit metric candidate: `webhook_dead_letter_total` (future metrics phase).
- Correlate by `deliveryId` and `sessionId`.

## Open Questions

- Should manual replay be exposed via API in v1.x or deferred?
- Do we need per-webhook dead-letter retention settings?

## Approval

- Product: Pending
- Engineering: Pending
- QA: Pending
