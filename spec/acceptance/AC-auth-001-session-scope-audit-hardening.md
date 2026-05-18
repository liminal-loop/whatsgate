# AC-auth-001 - Acceptance Criteria for Session Scope and Audit Hardening

## Metadata

- AC ID: AC-auth-001
- Spec ID: SPEC-auth-001
- Plan ID: PLAN-auth-001
- Owner: Security + QA

## Scenario Matrix

| AC ID | Scenario | Precondition | Action | Expected Result | Test Level | Automated |
|------|----------|--------------|--------|-----------------|------------|-----------|
| AC-001 | Scoped key without session context | API key has allowedSessions | Request route without sessionId | Request denied (fail-closed) | Unit | Yes |
| AC-002 | Scoped key with disallowed session | API key has allowedSessions | Request with non-allowed sessionId | Request denied | Unit | Yes |
| AC-003 | Scoped key with allowed session | API key has allowedSessions | Request with allowed sessionId | Request accepted | Unit | Yes |
| AC-004 | Unscoped key behavior unchanged | API key has no allowedSessions | Request without sessionId | Request accepted if other checks pass | Unit | Yes |
| AC-005 | Denial is logged with context | scoped key denied | Trigger denied request | Structured warning/error logging available | Unit | Yes |
| AC-006 | Raw key is never logged | any deny path | Inspect logs in test | No plain API key appears in logs | Unit | Yes |

## Contract Criteria

- No endpoint shape changes.
- Any optional reason-code response field is documented if exposed.

## Security Criteria

- Fail-closed semantics preserved for scoped keys.
- IP allowlisting semantics preserved.
- Audit logging preserved for all denial paths.

## Data Criteria

- No destructive schema updates.
- Additive audit metadata only if needed.

## Operational Criteria

- Health endpoints unaffected.
- Denial logs remain structured and searchable.

## Sign-off

- Product: Accepted as implemented baseline
- Engineering: Verified against source and tests
- QA: Covered by unit suite
