# PLAN-auth-001 - Implementation Plan for Session Scope and Audit Hardening

## Metadata

- Plan ID: PLAN-auth-001
- Spec ID: SPEC-auth-001
- Design ID: TD-auth-001
- Owner: Security + Backend Team
- Status: Completed (as-built)

## Milestones

1. Fail-closed session restriction enforcement implemented.
2. Guard extraction and IP normalization implemented.
3. Regression tests added for auth and guard paths.

## Atomic Task List

| Task ID | File Path | Symbol/Area | Change Type | Depends On | Estimate |
|--------|-----------|-------------|-------------|------------|----------|
| T-001 | src/modules/auth/auth.service.ts | validateApiKey | Completed | - | Done |
| T-002 | src/modules/auth/auth.service.ts | usage/stat updates | Completed | T-001 | Done |
| T-003 | src/modules/auth/guards/api-key.guard.ts | session/client IP extraction | Completed | - | Done |
| T-004 | src/modules/auth/auth.service.spec.ts | fail-closed coverage | Completed | T-001 | Done |
| T-005 | src/modules/auth/guards/api-key.guard.spec.ts | normalization coverage | Completed | T-003 | Done |
| T-006 | docs/04-security-design.md | control documentation | Completed | T-001 | Done |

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
- Restricted IP checks fail closed without client IP.
- Existing non-scoped key behavior remains unchanged.
- Related auth/guard tests pass.

## Residual Follow-ups

- Formalize denial reason-code taxonomy if public exposure is desired.
- Extend CIDR support to IPv6 if required.
