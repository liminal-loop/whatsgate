# TD-impl-005 - Contacts, Groups, Labels, Channels, Catalog, Status APIs (As-Built)

## Metadata

- Design ID: TD-impl-005
- Spec ID: SPEC-impl-005
- Status: Implemented
- Verified: 2026-05-18

## Design Overview

Domain controllers expose session-scoped WhatsApp capabilities by delegating to engine abstractions through `SessionService` and module services (for catalog/status where applicable).

## Key Components

- `ContactController`, `GroupController`, `LabelController`, `ChannelController`.
- `CatalogController` + `CatalogService`.
- `StatusController` + `StatusService`.

## Execution Model

- Controllers resolve engine by session.
- Operations fail when session engine is not available.
- Responses are direct engine/service results with lightweight wrappers.
