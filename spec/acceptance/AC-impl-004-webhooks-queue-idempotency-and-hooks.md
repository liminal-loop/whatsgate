# AC-impl-004 - Webhooks, Queue Dispatch, and Hook Pipeline (As-Built)

## Metadata

- AC ID: AC-impl-004
- Spec ID: SPEC-impl-004
- Status: Implemented baseline

## Acceptance Matrix

| AC ID | Scenario | Expected Result | Validation Source |
|------|----------|-----------------|-------------------|
| AC-001 | Create/list/update/delete webhook | CRUD endpoints persist and return webhook config | webhook controller/service |
| AC-002 | Test webhook | Test endpoint returns success/status or error details | webhook test operation |
| AC-003 | Dispatch matching events | Active matching webhooks are selected | dispatch filtering logic |
| AC-004 | Queue mode enabled | Jobs are enqueued with retries/backoff | queue path in service |
| AC-005 | Non-queue mode | Direct delivery path executes with timeout/signature headers | direct path in service |
