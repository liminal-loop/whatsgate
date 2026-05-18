# AC-qa-001 - REST API Contract Testing Acceptance Criteria

## Metadata

- AC ID: AC-qa-001
- Spec ID: SPEC-qa-001
- Plan ID: PLAN-qa-001
- Owner: Engineering

## Scenario Matrix

| AC ID | Scenario | Precondition | Action | Expected Result | Test Level | Automated |
|------|----------|--------------|--------|-----------------|------------|-----------|
| AC-001 | Route contract snapshot coverage | Controllers compiled in test module | Run `npm run test:e2e` | Snapshot includes all REST operations | E2E | Yes |
| AC-002 | OpenAPI parity coverage | Contract test suite enabled | Run `npm run test:e2e` | Implemented method/path pairs match OpenAPI 1:1 | E2E | Yes |
| AC-003 | Security contract | Global API key scheme configured | Run `npm run test:e2e` | Non-public routes enforce API-key contract in OpenAPI | E2E | Yes |
| AC-004 | DTO contract | REST body handlers exist | Run `npm run test:e2e` | No inline object body metatype (`Object`) is accepted | E2E | Yes |

## Contract Criteria

- API compatibility gate fails on route/security/body contract drift.

## Security Criteria

- Authentication contract remains required for all non-public operations.

## Operational Criteria

- Contract tests execute in standard validation pipeline.
