# AC-webhook-001 - Acceptance Criteria for Webhook Dead-Letter Handling

## Metadata

- AC ID: AC-webhook-001
- Spec ID: SPEC-webhook-001
- Plan ID: PLAN-webhook-001
- Owner: QA + Backend

## Scenario Matrix

| AC ID | Scenario | Precondition | Action | Expected Result | Test Level | Automated |
|------|----------|--------------|--------|-----------------|------------|-----------|
| AC-001 | Non-final failure remains retriable | webhook attempt below maxRetries | Processor handles failure | Retries continue with backoff | Unit | Yes |
| AC-002 | Final failure transitions to dead-letter | final attempt reached | Processor handles failure | Dead-letter persistence | Unit | No (not implemented) |
| AC-003 | Dead-letter hook emitted | final attempt failure | Processor handles failure | `webhook:dead-letter` emitted | Unit | No (not implemented) |
| AC-004 | Query filter returns dead-letter rows | mixed delivery states persisted | Query dead-letter status | Filtered dead-letter results returned | Integration | No (not implemented) |
| AC-005 | Existing success path unchanged | webhook target returns 2xx | Processor handles delivery | Delivery success path unchanged | Unit | Yes |
| AC-006 | Secrets are not leaked in logs | failure contains sensitive input | Processor logs failure | Sensitive data redacted/omitted | Unit | Partially |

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

- Product: Backlog accepted
- Engineering: Gap confirmed against source
- QA: Partial coverage exists; full criteria pending implementation
