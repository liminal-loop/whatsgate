# SPEC-impl-005 - Contacts, Groups, Labels, Channels, Catalog and Status APIs (Implemented)

## Metadata

- Spec ID: SPEC-impl-005
- Title: Extended WhatsApp domain APIs
- Status: Implemented
- Type: Reverse-engineered from source
- Last Verified Against Source: 2026-05-18

## Summary

The API exposes multiple domain modules over active sessions: contacts, groups, labels, channels/newsletters, catalog/product messaging, and WhatsApp status operations.

## Source of Truth

- `src/modules/contact/contact.controller.ts`
- `src/modules/group/group.controller.ts`
- `src/modules/label/label.controller.ts`
- `src/modules/channel/channel.controller.ts`
- `src/modules/catalog/catalog.controller.ts`
- `src/modules/status/status.controller.ts`

## Implemented API Surface (Highlights)

- Contacts:
  - `GET /sessions/:sessionId/contacts`
  - `GET /sessions/:sessionId/contacts/:contactId`
  - `GET /sessions/:sessionId/contacts/check/:number`
  - `GET /sessions/:sessionId/contacts/:contactId/profile-picture`
  - `POST /sessions/:sessionId/contacts/:contactId/block`
  - `DELETE /sessions/:sessionId/contacts/:contactId/block`
- Groups:
  - CRUD-like operations for group details, participants, subject/description updates, leave, invite code get/revoke.
- Labels:
  - Label listing/details and add/remove labels on chat.
- Channels:
  - List/get/subscription/unsubscription and message retrieval.
- Catalog:
  - Catalog info, product list/detail, send product, send catalog message.
- Status:
  - Read statuses, read contact statuses, post text/image/video status, delete own status.

## Implemented Behavior

- All modules resolve engines through session context; non-started sessions fail.
- Controllers delegate directly to engine-backed methods for WhatsApp operations.
- Domain responses are mostly pass-through wrappers from engine/service results.

## Security and Access

- API key auth applies globally except explicitly public endpoints.
- Some domain controllers rely on global guard without additional role decorator granularity.

## Known Constraints

- Certain capabilities (labels/channels/catalog/status) depend on WhatsApp account type and engine support.
- Error handling in some controllers throws generic errors when session/target not found.
