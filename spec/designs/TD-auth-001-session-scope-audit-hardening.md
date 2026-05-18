# TD-auth-001 - Technical Design for Session Scope and Audit Hardening

## Metadata

- Design ID: TD-auth-001
- Spec ID: SPEC-auth-001
- Owner: Security + Backend Team
- Status: Draft
- Created: 2026-05-18
- Updated: 2026-05-18

## Architecture Context

Authorization currently validates API key identity, optional IP restrictions, and optional session restrictions. This design standardizes denial reasons and ensures fail-closed behavior is consistently audited.

## Existing Components Reused

- src/modules/auth/auth.service.ts
- src/modules/auth/guards/api-key.guard.ts
- src/modules/audit/*
- src/common/services/logger.service.ts

## Proposed Changes by Area

- src/modules/auth/auth.service.ts:
  - Normalize session-scope denial reason codes.
  - Emit structured denial metadata.
- src/modules/auth/guards/api-key.guard.ts:
  - Ensure session ID extraction is consistent and null-safe.
- src/modules/auth/auth.service.spec.ts:
  - Add denial-code and fail-closed regression tests.
- src/modules/auth/guards/api-key.guard.spec.ts:
  - Add tests for missing session context and route variants.

## Sequence Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant G as ApiKeyGuard
    participant A as AuthService
    participant AU as Audit

    C->>G: Request with X-API-Key
    G->>A: validateApiKey(key, clientIp, sessionId)
    alt session scoped key and missing sessionId
        A->>AU: auth_denied_missing_session
        A-->>G: forbidden
    else session scoped key and disallowed sessionId
        A->>AU: auth_denied_scope_mismatch
        A-->>G: forbidden
    else allowed
        A-->>G: success
    end
```

## Data Model and Persistence

- Existing audit model reused.
- Optional additive metadata fields only if needed.
- No destructive entity changes.

## API / Contract Changes

- No endpoint path changes.
- Optional stable internal reason-code field in error body if enabled.

## Failure Modes and Recovery

- If audit write fails, request still denied and warning logged.
- Missing session context always denied for scoped keys.

## Security Delta

- Strengthens fail-closed session-scope enforcement.
- Improves denial traceability without exposing sensitive key data.

## Performance Impact

- Negligible overhead (additional audit metadata composition only on denials).

## Test Design Mapping

- Unit:
  - Missing session context denied for scoped keys.
  - Scoped mismatch denied with expected reason code.
  - Unscoped keys unaffected.
- Integration:
  - Guard extracts session ID from expected route patterns.
- E2E:
  - Restricted key cannot access non-scoped routes when scope is required.

## Release Strategy

- No feature flag required.
- Rollout in one patch release with regression tests.
