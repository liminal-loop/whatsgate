# Spec-Driven Development (SDD)

This folder defines the default process for planning and building new features in WhatsGate.

## Why SDD

- Clarifies scope before coding.
- Reduces regressions by mapping requirements to tests.
- Makes reviews faster with explicit design and acceptance criteria.

## Workflow

1. Create feature spec from `spec/templates/feature-spec.md`.
2. Create technical design from `spec/templates/technical-design.md`.
3. Create implementation plan from `spec/templates/implementation-plan.md`.
4. Create acceptance criteria from `spec/templates/acceptance-criteria.md`.
5. Implement in small PRs linked to these documents.

## Naming

- Specs: `spec/features/SPEC-<domain>-<nnn>-<slug>.md`
- Designs: `spec/designs/TD-<domain>-<nnn>-<slug>.md`
- Plans: `spec/plans/PLAN-<domain>-<nnn>-<slug>.md`
- Acceptance: `spec/acceptance/AC-<domain>-<nnn>-<slug>.md`

## Repository Constraints (v1)

- Runtime baseline: Node.js 26.
- TypeScript baseline: 5.9.x.
- Database baseline: TypeORM synchronize alignment (no migration scripts by default).
- Validation baseline for backend changes: lint, test, build.

## Validation

Run the advisory validator locally:

`npm run sdd:validate`

The validator is warning-oriented and does not block CI by default.

## Reference Example Pack

- Feature Spec: `spec/features/SPEC-webhook-001-dead-letter-retry-observability.md`
- Technical Design: `spec/designs/TD-webhook-001-dead-letter-retry-observability.md`
- Implementation Plan: `spec/plans/PLAN-webhook-001-dead-letter-retry-observability.md`
- Acceptance Criteria: `spec/acceptance/AC-webhook-001-dead-letter-retry-observability.md`

## Reference Example Pack (Security)

- Feature Spec: `spec/features/SPEC-auth-001-session-scope-audit-hardening.md`
- Technical Design: `spec/designs/TD-auth-001-session-scope-audit-hardening.md`
- Implementation Plan: `spec/plans/PLAN-auth-001-session-scope-audit-hardening.md`
- Acceptance Criteria: `spec/acceptance/AC-auth-001-session-scope-audit-hardening.md`

## Reverse-Engineered Implemented Specs

Implemented `impl-*` packs are intentionally maintained as lightweight traceability stubs.
Canonical current-state behavior is documented under `docs/`, with tests as executable evidence.
Applied similarly to archived QA/Auth hardening packs (`qa-*`, `auth-*`) once implementation is complete.

- `spec/features/SPEC-impl-001-session-lifecycle-and-engine-orchestration.md`
- `spec/features/SPEC-impl-002-auth-api-key-rbac-and-scope-controls.md`
- `spec/features/SPEC-impl-003-messaging-and-bulk-delivery.md`
- `spec/features/SPEC-impl-004-webhooks-queue-idempotency-and-hooks.md`
- `spec/features/SPEC-impl-005-contacts-groups-labels-channels-catalog-and-status.md`
- `spec/features/SPEC-impl-006-platform-observability-events-plugins-and-ops.md`

## Active QA Contract Pack

WebSocket protocol/contract documentation is maintained in `docs/06-api-specification.md`.

- `spec/features/SPEC-qa-001-rest-api-contract-testing.md`
- `spec/designs/TD-qa-001-rest-api-contract-testing.md`
- `spec/plans/PLAN-qa-001-rest-api-contract-testing.md`
- `spec/acceptance/AC-qa-001-rest-api-contract-testing.md`
