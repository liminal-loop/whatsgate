# TD-impl-002 - API Key Auth, RBAC, and Scope Controls (As-Built)

## Metadata

- Design ID: TD-impl-002
- Spec ID: SPEC-impl-002
- Status: Implemented
- Verified: 2026-05-18

## Design Overview

Authentication is enforced by `ApiKeyGuard`, which delegates validation to `AuthService` and applies role checks using metadata decorators.

## Key Components

- `AuthService`: key hashing, lifecycle, validation, IP/session restrictions.
- `ApiKeyGuard`: key extraction from headers, client IP normalization, session context forwarding.
- `AuthController`: admin key management endpoints.
- `AuthValidateController`: simple key validity probe endpoint.
- `bootstrap (main.ts)`: OpenAPI security scheme and global `X-API-Key` requirement for protected REST APIs.

## Control Model

- Hash-based key lookup with active/expiry checks.
- Optional IP allowlisting with exact and IPv4 CIDR logic.
- Optional session scoping with fail-closed behavior.
- Role hierarchy: viewer < operator < admin.
