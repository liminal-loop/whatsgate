# SPEC-auth-001 - Session Scope and Audit Hardening for API Keys

## Metadata

- Spec ID: SPEC-auth-001
- Title: Session scope and audit hardening for API key authorization
- Owner: Security + Backend Team
- Status: Implemented (as-built)
- Created: 2026-05-18
- Updated: 2026-05-18
- Related Requirement IDs: NFR-SE-001, NFR-SE-004, NFR-SE-006, NFR-MT-006

## Problem Statement

Session-restricted API keys must deny unauthorized access in a fail-closed manner while preserving useful operational evidence for troubleshooting and audits.

## Business Value

- Reduced unauthorized access risk.
- Better forensic traceability during incident response.
- Stronger confidence in session isolation controls.

## Scope (Implemented)

### In Scope

- Fail-closed denial when `allowedSessions` is configured and request lacks `sessionId`.
- Fail-closed denial when `sessionId` is not in allowed list.
- IP restriction checks with exact and CIDR matching.
- Guard-level session extraction from route params and client IP normalization.
- Unit coverage in auth service and guard specs.

### Out of Scope

- OAuth/JWT migration.
- Multi-tenant auth model.
- IPv6 CIDR range enforcement.

## User Stories

- As an operator, I want all denied API-key requests to include clear reason codes in audit logs.
- As a security reviewer, I want session-scoped keys to fail closed when session context is missing.

## Functional Requirements (As-Built)

- FR-AUTH-NEW-001: Implemented. Session-scoped keys are denied when session context is missing.
- FR-AUTH-NEW-002: Implemented. Session-scoped keys are denied when session is not allowed.
- FR-AUTH-NEW-003: Partially implemented. Structured logging exists; dedicated per-denial audit event taxonomy is limited.
- FR-AUTH-NEW-004: Implemented. Unrestricted keys continue to work when other checks pass.

## Non-Functional Requirements

- NFR-AUTH-NEW-001: Denial logic remains deterministic and side-effect free.
- NFR-AUTH-NEW-002: No measurable latency regression for successful auth checks.

## Security and Privacy Requirements

- SEC-AUTH-001: Never log raw API keys.
- SEC-AUTH-002: Preserve IP allowlisting checks and fail-closed semantics.
- SEC-AUTH-003: Audit logs must include request correlation identifiers when available.

## Data and Persistence Notes

- No breaking schema change is required for the implemented controls.
- API key usage metadata (`lastUsedAt`, `usageCount`) is persisted on successful auth.
- Rollback approach: disable strict session validation path while preserving key hash validation.

## API and Event Contract Changes

- No public API path change.
- Guard error messages are enforced through unauthorized responses.

## Observability

- Warning logs for denied IPs and auth errors are implemented.
- Startup banner logs generated/default key visibility and API docs URL.

## Current Gaps

- Denial reason-code enumeration is not yet formalized as explicit API contract.
- Audit action vocabulary for all auth denial scenarios can be further standardized.

## Source References

- `src/modules/auth/auth.service.ts`
- `src/modules/auth/guards/api-key.guard.ts`
- `src/modules/auth/auth.service.spec.ts`
- `src/modules/auth/guards/api-key.guard.spec.ts`
