# SPEC-auth-001 - Session Scope and Audit Hardening for API Keys

## Metadata

- Spec ID: SPEC-auth-001
- Title: Session scope and audit hardening for API key authorization
- Owner: Security + Backend Team
- Status: Draft
- Created: 2026-05-18
- Updated: 2026-05-18
- Related Requirement IDs: NFR-SE-001, NFR-SE-004, NFR-SE-006, NFR-MT-006

## Problem Statement

Session-restricted API keys can be misused if request context is incomplete or if denial paths are not consistently audited.

## Business Value

- Reduced unauthorized access risk.
- Better forensic traceability during incident response.
- Stronger confidence in session isolation controls.

## Scope

### In Scope

- Enforce fail-closed behavior for missing or invalid session context.
- Standardize authorization denial reason codes.
- Emit explicit audit events for session-scope denials.
- Add regression coverage for auth guard and auth service denial paths.

### Out of Scope

- RBAC redesign.
- OAuth/JWT support.
- Tenant model changes.

## User Stories

- As an operator, I want all denied API-key requests to include clear reason codes in audit logs.
- As a security reviewer, I want session-scoped keys to fail closed when session context is missing.

## Functional Requirements

- FR-AUTH-NEW-001: Deny session-scoped key usage when route session ID is absent.
- FR-AUTH-NEW-002: Deny session-scoped key usage when provided session ID is not allowed.
- FR-AUTH-NEW-003: Persist structured audit event with denial reason and request metadata.
- FR-AUTH-NEW-004: Keep unrestricted keys behavior unchanged.

## Non-Functional Requirements

- NFR-AUTH-NEW-001: Denial logic remains deterministic and side-effect free.
- NFR-AUTH-NEW-002: No measurable latency regression for successful auth checks.

## Security and Privacy Requirements

- SEC-AUTH-001: Never log raw API keys.
- SEC-AUTH-002: Preserve IP allowlisting checks and fail-closed semantics.
- SEC-AUTH-003: Audit logs must include request correlation identifiers when available.

## Data and Persistence Notes

- No schema-breaking changes expected.
- Optional additive audit metadata fields allowed under synchronize mode.
- Rollback approach: disable new denial-code writing while keeping auth checks intact.

## API and Event Contract Changes

- No public API contract change.
- Internal denial payload gains stable reason-code field.

## Observability

- Add/standardize warning logs for denial reasons.
- Emit audit action identifiers: `auth_denied_missing_session`, `auth_denied_scope_mismatch`.

## Open Questions

- Should denial reason codes be exposed in API error responses or remain internal-only?

## Approval

- Product: Pending
- Engineering: Pending
- QA: Pending
