# TD-impl-006 - Platform Ops, Events, Plugins, Settings, Stats, Health (As-Built)

## Metadata

- Design ID: TD-impl-006
- Spec ID: SPEC-impl-006
- Status: Implemented
- Verified: 2026-05-18

## Design Overview

Operational controllers provide infrastructure visibility/control, while events and plugin modules provide runtime extensibility and observability.

## Key Components

- `InfraController`: infra status, config generation, restart, data export/import, storage migration.
- `EventsGateway`: websocket auth and room-based subscription/event emission.
- `PluginsController`: plugin lifecycle/config/health controls.
- `SettingsController`, `StatsController`, `HealthController`, `AuditController`.

## Runtime and Safety Notes

- Infra write endpoints are role protected.
- Health endpoints are public for probe integration.
- Storage import enforces path constraints within data directory.
