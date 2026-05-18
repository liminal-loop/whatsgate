# SPEC-impl-002 - API Key Auth, RBAC, IP and Session Scope Controls (Implemented)

## Metadata

- Spec ID: SPEC-impl-002
- Title: API key management and enforcement controls
- Status: Implemented
- Type: Reverse-engineered from source
- Last Verified Against Source: 2026-05-18

## Summary

The system implements API key authentication with role hierarchy, key lifecycle management, optional IP allowlisting (exact + CIDR), and session-scoped authorization with fail-closed behavior.

## Source of Truth

- `src/modules/auth/auth.controller.ts`
- `src/modules/auth/auth-validate.controller.ts`
- `src/modules/auth/auth.service.ts`
- `src/modules/auth/guards/api-key.guard.ts`
- `src/modules/auth/entities/api-key.entity.ts`
- `src/main.ts`

## Implemented API Surface

- `POST /auth/api-keys`
- `GET /auth/api-keys`
- `GET /auth/api-keys/:id`
- `PUT /auth/api-keys/:id`
- `DELETE /auth/api-keys/:id`
- `POST /auth/api-keys/:id/revoke`
- `POST /auth/validate`

## Implemented Behavior

- API keys are stored as SHA-256 hashes; plaintext keys are not persisted.
- On first startup, a secure default admin key is generated and logged.
- Roles are hierarchical: `viewer < operator < admin`.
- Guard accepts `X-API-Key` and `Authorization: Bearer` formats.
- OpenAPI contract defines `X-API-Key` as the primary security scheme for protected REST operations.
- IP restrictions support exact values and IPv4 CIDR matching.
- Restricted keys fail closed when required `clientIp` or `sessionId` is missing.
- Usage metadata is updated (`lastUsedAt`, `usageCount`) on successful validation.

## Security Characteristics

- Revoked or expired keys are rejected.
- Session scope validation rejects keys not authorized for the route session.
- Client IP is derived from `request.ip` / socket address and normalized for IPv4-mapped values.

## Known Constraints

- CIDR parsing currently covers IPv4 only.
- `auth/validate` endpoint validates key presence/validity but is not a full permission probe.
