# TD-impl-004 - Webhooks, Queue Dispatch, and Hook Pipeline (As-Built)

## Metadata

- Design ID: TD-impl-004
- Spec ID: SPEC-impl-004
- Status: Implemented
- Verified: 2026-05-18

## Design Overview

Webhook dispatch supports queue mode and direct mode. Payloads carry idempotency and delivery identifiers. Hook lifecycle points allow plugin interception and observability.

## Key Components

- `WebhookService`: CRUD, test delivery, dispatch orchestration.
- `WebhookController` + `WebhooksListController`: API surface.
- Queue processor: retry/backoff execution when queue mode enabled.

## Dispatch Characteristics

- Event matching by exact event or wildcard.
- Optional HMAC signature with webhook secret.
- Hook points before and after delivery phases.
