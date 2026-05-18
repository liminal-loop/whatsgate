# TD-impl-003 - Messaging and Bulk Delivery (As-Built)

## Metadata

- Design ID: TD-impl-003
- Spec ID: SPEC-impl-003
- Status: Implemented
- Verified: 2026-05-18

## Design Overview

Messaging endpoints delegate to message services for direct sends and to `BulkMessageService` for async batch processing with persisted progress and cancellable state.

## Key Components

- `MessageController` and `MessageService` for single-message operations.
- `BulkMessageService` and `MessageBatch` entity for batch lifecycle.

## Batch Pipeline

- Create batch -> persist `pending` -> async process loop.
- Per-recipient result tracking with sent/failed statuses.
- Delay strategy supports base delay and randomization.
- Cancellation flips processing flag and marks batch cancelled.
