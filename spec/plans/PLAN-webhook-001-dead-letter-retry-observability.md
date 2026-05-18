# PLAN-webhook-001 - Implementation Plan for Webhook Dead-Letter Handling

## Metadata

- Plan ID: PLAN-webhook-001
- Spec ID: SPEC-webhook-001
- Design ID: TD-webhook-001
- Owner: Backend Team
- Status: Draft

## Milestones

1. Model and persistence updates.
2. Processor transition and hook emission.
3. Query/filter support and tests.

## Atomic Task List

| Task ID | File Path | Symbol/Area | Change Type | Depends On | Estimate |
|--------|-----------|-------------|-------------|------------|----------|
| T-001 | src/modules/webhook/entities/* | Delivery status enum | Add `dead-letter` value | - | S |
| T-002 | src/modules/webhook/entities/* | failure metadata fields | Add nullable columns | T-001 | S |
| T-003 | src/modules/queue/processors/webhook.processor.ts | final-attempt branch | Persist dead-letter state | T-002 | M |
| T-004 | src/modules/queue/processors/webhook.processor.ts | hook events | Emit `webhook:dead-letter` | T-003 | S |
| T-005 | src/modules/webhook/webhook.service.ts | delivery list filters | Support `status=dead-letter` | T-001 | S |
| T-006 | src/modules/webhook/webhook.service.spec.ts | query tests | Add dead-letter filter tests | T-005 | S |
| T-007 | src/modules/queue/processors/webhook.processor.spec.ts | processor tests | Add final-failure dead-letter assertions | T-003 | S |
| T-008 | docs/06-api-specification.md | delivery endpoint docs | Add status filter details | T-005 | S |

## Parallelization Groups

- Group A: T-001, T-002, T-005
- Group B: T-003, T-004
- Group C: T-006, T-007, T-008

## Validation Plan

- npm run lint
- npm test
- npm run build
- npm run test:e2e (if queue bootstrap/runtime behavior changes)

## Definition of Done

- Dead-letter status persisted only on terminal retry failure.
- New hook emitted with documented payload.
- Query endpoint supports dead-letter filter.
- Tests mapped from acceptance criteria pass.

## Rollback Plan

- Keep additive schema fields.
- Disable dead-letter status writes in processor if rollback is required.
- Continue existing retry and error hook behavior.
