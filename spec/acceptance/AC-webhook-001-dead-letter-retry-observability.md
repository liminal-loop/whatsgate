# AC-webhook-001 - Acceptance Criteria for Webhook Dead-Letter Handling

## Metadata

- AC ID: AC-webhook-001
- Spec ID: SPEC-webhook-001
- Plan ID: PLAN-webhook-001
- Owner: QA + Backend

## Scenario Matrix

| AC ID | Scenario | Precondition | Action | Expected Result | Test Level | Automated |
|------|----------|--------------|--------|-----------------|------------|-----------|
| AC-001 | Non-final failure remains retriable | webhook attempt=1, maxRetries=3 | Processor handles failure | Status remains retryable, no dead-letter flag | Unit | Yes |
| AC-002 | Final failure transitions to dead-letter | webhook attempt=3, maxRetries=3 | Processor handles failure | Delivery marked `dead-letter`, failedAt and finalError set | Unit | Yes |
| AC-003 | Dead-letter hook emitted | final attempt failure | Processor handles failure | `webhook:dead-letter` emitted once with required metadata | Unit | Yes |
| AC-004 | Query filter returns dead-letter rows | database contains mixed statuses | Request delivery list with `status=dead-letter` | Only dead-letter deliveries returned | Integration | Yes |
| AC-005 | Existing success path unchanged | webhook target returns 200 | Processor handles delivery | Delivery status remains delivered, no dead-letter fields | Unit | Yes |
| AC-006 | Secrets are not leaked in logs | failure includes sensitive headers | Processor logs failure | Logs exclude secrets, include delivery identifiers | Unit | Yes |

## Contract Criteria

- Existing delivery APIs remain backward compatible.
- New status filter `dead-letter` is accepted and documented.
- Hook payload for `webhook:dead-letter` includes `deliveryId`, `webhookId`, `attempt`, `maxRetries`, `error`.

## Security Criteria

- Authentication and authorization paths unchanged.
- Existing rate limiting still applied to delivery-query endpoints.
- Audit events retained for terminal failures.

## Data Criteria

- Additive nullable fields only for v1 synchronize safety.
- Startup succeeds with synchronize enabled.

## Operational Criteria

- Health endpoints remain unaffected.
- Logs provide actionable failure metadata.

## Sign-off

- Product: Pending
- Engineering: Pending
- QA: Pending
