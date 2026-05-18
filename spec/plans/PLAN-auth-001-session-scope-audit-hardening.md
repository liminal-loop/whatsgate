# PLAN-auth-001 - Implementation Plan for Session Scope and Audit Hardening

## Metadata

- Plan ID: PLAN-auth-001
- Spec ID: SPEC-auth-001
- Design ID: TD-auth-001
- Owner: Security + Backend Team
- Status: Draft

## Milestones

1. Normalize denial reason handling in auth service.
2. Align guard session context extraction and enforcement.
3. Expand automated regression tests and docs references.

## Atomic Task List

| Task ID | File Path | Symbol/Area | Change Type | Depends On | Estimate |
|--------|-----------|-------------|-------------|------------|----------|
| T-001 | src/modules/auth/auth.service.ts | validateApiKey | Add stable denial reason codes | - | S |
| T-002 | src/modules/auth/auth.service.ts | audit/log payload | Include session denial metadata | T-001 | S |
| T-003 | src/modules/auth/guards/api-key.guard.ts | session ID extraction | Normalize route param handling | - | S |
| T-004 | src/modules/auth/auth.service.spec.ts | denial scenarios | Add missing-context and scope-mismatch tests | T-001 | S |
| T-005 | src/modules/auth/guards/api-key.guard.spec.ts | route tests | Add extraction and null-safe cases | T-003 | S |
| T-006 | docs/04-security-design.md | auth section | Document denial reason semantics | T-001 | S |

## Parallelization Groups

- Group A: T-001, T-003
- Group B: T-002, T-004, T-005
- Group C: T-006

## Validation Plan

- npm run lint
- npm test
- npm run build
- npm run test:e2e (if request lifecycle/guard bootstrap behavior changes)

## Definition of Done

- Session-scoped keys fail closed when session context is missing.
- Denial reasons are stable and auditable.
- Existing non-scoped key behavior remains unchanged.
- Related auth tests pass and cover edge cases.

## Rollback Plan

- Revert denial reason code mapping changes.
- Keep strict session-scope enforcement active.
- Retain audit compatibility fields.
