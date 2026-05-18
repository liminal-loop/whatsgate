# TD-auth-001 - Technical Design for Session Scope and Audit Hardening

## Metadata

- Design ID: TD-auth-001
- Spec ID: SPEC-auth-001
- Owner: Security + Backend Team
- Status: Implemented (as-built)
- Created: 2026-05-18
- Updated: 2026-05-18

## Architecture Context

Authorization validates API key hash, active/expiry state, optional IP restrictions, and optional session restrictions. Guard passes normalized client IP and route session context into auth validation.

## Existing Components Reused

- src/modules/auth/auth.service.ts
- src/modules/auth/guards/api-key.guard.ts
- src/modules/audit/*
- src/common/services/logger.service.ts

## Implemented Design by Area

- `src/modules/auth/auth.service.ts`:
  - `validateApiKey(rawKey, clientIp?, sessionId?)` enforces fail-closed checks for restricted keys.
  - CIDR parsing and exact IP checks are enforced before session checks.
  - Successful auth updates usage stats in DB.
- `src/modules/auth/guards/api-key.guard.ts`:
  - Extracts API key from `X-API-Key` or `Bearer` header.
  - Resolves session context from route params and normalizes client IP.
- Tests:
  - `auth.service.spec.ts` and `api-key.guard.spec.ts` cover fail-closed and normalization paths.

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

- Existing `ApiKey` entity reused.
- No destructive data model changes.
- Runtime usage fields are updated per successful request.

## API / Contract Changes

- No endpoint path changes required.
- Authorization failures surface as `UnauthorizedException` messages.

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

- Implemented and validated via existing auth/guard unit test suites.
- No feature flag used.
