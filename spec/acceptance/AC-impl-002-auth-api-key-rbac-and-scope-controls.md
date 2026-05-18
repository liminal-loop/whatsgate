# AC-impl-002 - API Key Auth, RBAC, and Scope Controls (As-Built)

## Metadata

- AC ID: AC-impl-002
- Spec ID: SPEC-impl-002
- Status: Implemented baseline

## Acceptance Matrix

| AC ID | Scenario | Expected Result | Validation Source |
|------|----------|-----------------|-------------------|
| AC-001 | Missing/invalid API key | Unauthorized response | Guard + service behavior |
| AC-002 | Revoked/expired key | Unauthorized response | AuthService checks |
| AC-003 | IP-restricted key with missing IP | Denied (fail-closed) | AuthService validation |
| AC-004 | Session-restricted key missing session | Denied (fail-closed) | AuthService validation |
| AC-005 | Role-insufficient request | Unauthorized due to role hierarchy | Guard `hasPermission` path |
| AC-006 | OpenAPI security for protected REST endpoints | `X-API-Key` requirement is declared in generated docs | `main.ts` Swagger builder + `/api/docs-json` |
