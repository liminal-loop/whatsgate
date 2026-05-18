# SPEC-qa-001 - REST API Contract Testing Baseline

## Metadata

- Spec ID: SPEC-qa-001
- Title: REST API contract testing to prevent breaking changes
- Owner: Engineering
- Status: Implemented
- Created: 2026-05-18
- Updated: 2026-05-18

## Problem Statement

REST endpoints can change unintentionally (path, method, security, request schema), causing downstream client breakage.

## Scope

### In Scope

- Contract tests for all implemented REST operations.
- OpenAPI parity checks against implemented controller routes.
- Security contract checks for API key protection on non-public routes.
- DTO contract checks for request body handlers.

### Out of Scope

- WebSocket contract testing.
- Business-level response payload schema deep assertions for every endpoint.

## Functional Requirements

- FR-QA-001: Contract test suite must enumerate all REST operations from controller metadata.
- FR-QA-002: Contract test suite must enforce 100% OpenAPI parity for method/path pairs.
- FR-QA-003: Contract test suite must fail on missing API-key security contract for non-public routes.
- FR-QA-004: Contract test suite must fail when body handlers use inline object types instead of DTO classes.

## Security and Privacy Requirements

- SEC-QA-001: Non-public operations must remain API-key protected in OpenAPI contract.

## API and Event Contract Changes

- No runtime endpoint additions/removals in this feature.
- Test-only contract gates introduced.

## Observability

- Contract test outputs provide explicit failing operation identifiers on drift.
