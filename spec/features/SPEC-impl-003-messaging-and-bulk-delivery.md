# SPEC-impl-003 - Messaging APIs and Bulk Delivery Pipeline (Implemented)

## Metadata

- Spec ID: SPEC-impl-003
- Title: Message sending, history, reactions, and bulk delivery
- Status: Implemented
- Type: Reverse-engineered from source
- Last Verified Against Source: 2026-05-18

## Summary

WhatsGate provides per-session message history and rich outbound operations including text/media/location/contact/sticker/reply/forward/reaction/delete plus asynchronous bulk sending with progress tracking and cancellation.

## Source of Truth

- `src/modules/message/message.controller.ts`
- `src/modules/message/message.service.ts`
- `src/modules/message/bulk-message.service.ts`
- `src/modules/message/entities/message-batch.entity.ts`

## Implemented API Surface

- `GET /sessions/:sessionId/messages`
- `POST /sessions/:sessionId/messages/send-text`
- `POST /sessions/:sessionId/messages/send-image`
- `POST /sessions/:sessionId/messages/send-video`
- `POST /sessions/:sessionId/messages/send-audio`
- `POST /sessions/:sessionId/messages/send-document`
- `POST /sessions/:sessionId/messages/send-location`
- `POST /sessions/:sessionId/messages/send-contact`
- `POST /sessions/:sessionId/messages/send-sticker`
- `POST /sessions/:sessionId/messages/reply`
- `POST /sessions/:sessionId/messages/forward`
- `POST /sessions/:sessionId/messages/react`
- `GET /sessions/:sessionId/messages/:chatId/:messageId/reactions`
- `POST /sessions/:sessionId/messages/delete`
- `POST /sessions/:sessionId/messages/send-bulk`
- `GET /sessions/:sessionId/messages/batch/:batchId`
- `POST /sessions/:sessionId/messages/batch/:batchId/cancel`

## Implemented Behavior

- Message history supports chat filter and pagination (`limit`, `offset`).
- Outbound operations require operator role.
- Bulk pipeline creates persisted batches with async processing.
- Bulk messages support templated variables replacement per recipient.
- Batch options support delay, randomized delay, and stop-on-error behavior.
- Batch status includes progress counters and per-recipient results.
- Running batches can be cancelled via explicit endpoint.

## Reliability Characteristics

- Batch processing persists intermediate progress.
- Failed messages are captured with error metadata.
- Session must be active for batch creation and processing.

## Known Constraints

- Bulk sending is in-process worker logic; restart behavior depends on persisted state and service restart path.
- Delay jitter uses randomized additional delay for anti-ban pacing, not strict rate guarantee.
