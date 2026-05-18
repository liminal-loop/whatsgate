# AC-impl-006 - Platform Ops, Events, Plugins, Settings, Stats, Health (As-Built)

## Metadata

- AC ID: AC-impl-006
- Spec ID: SPEC-impl-006
- Status: Implemented baseline

## Acceptance Matrix

| AC ID | Scenario | Expected Result | Validation Source |
|------|----------|-----------------|-------------------|
| AC-001 | Infra visibility | Status/engine/health endpoints provide runtime infrastructure snapshot | infra controller |
| AC-002 | Data/storage migration APIs | Export/import endpoints process data and storage with safeguards | infra controller |
| AC-003 | WebSocket auth/subscriptions | Valid API key required; subscribe/unsubscribe/ping protocol functions | events gateway |
| AC-004 | Plugin lifecycle endpoints | List/get/enable/disable/config/health endpoints are available | plugins controller |
| AC-005 | Ops telemetry endpoints | Stats/settings/health/audit endpoints are accessible per guard rules | respective modules |
