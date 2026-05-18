# TD-qa-001 - REST API Contract Testing Design

## Metadata

- Design ID: TD-qa-001
- Spec ID: SPEC-qa-001
- Owner: Engineering
- Status: Implemented
- Created: 2026-05-18
- Updated: 2026-05-18

## Architecture Context

Contract tests run in e2e scope and inspect controller metadata plus generated OpenAPI docs without requiring live infrastructure dependencies.

## Existing Components Reused

- Nest route metadata keys (`PATH_METADATA`, `METHOD_METADATA`, `ROUTE_ARGS_METADATA`).
- `SwaggerModule` and `DocumentBuilder` from Nest Swagger.
- `PUBLIC_KEY` auth metadata.

## Proposed Changes by Area

- `test/rest-api-contract.e2e-spec.ts`: new contract test suite.
- `docs/09-testing-strategy.md`: testing strategy update.

## Contract Checks

- Route inventory snapshot for all REST operations.
- OpenAPI method/path parity check (100% coverage).
- API-key security contract enforcement for non-public operations.
- Body DTO contract enforcement (no inline object body metatypes).

## Security Delta

- Adds automated guardrail to detect accidental auth contract weakening in API docs/contract.

## Test Design Mapping

- E2E: contract coverage, OpenAPI parity, security contract, DTO contract.
