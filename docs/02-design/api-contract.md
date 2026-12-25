# Loopback API v1

All routes below use /api/v1. JSON requests carry the per-launch token in a custom header. Require exact Host including port and same Origin on writes. Reject cross-site fetches. Return no-store JSON except attachments. No filesystem path parameters.

Method and route | Input | Success
---|---|---
GET /repository | none | 200 launcher-selected opaque ID and up to 50 recent commit IDs
POST /snapshots | repositoryId, base, candidate | 201 snapshot ID and paged changes
GET /snapshots/{id}/changes | offset, limit 1–100 | 200 rows, total and completeness
POST /contracts | [contract](data-model.md) from form or import, expected prior revision on edit | 201 version and digest
GET /contracts/{id} | revision | 200 immutable contract
POST /events | snapshotId and events array | 201 batch ID, links, unknowns and warnings
POST /previews | snapshotId, contract ID and revision, optional batch ID | 201 check summary, policy and single-use preview ID expiring in five minutes
POST /runs | previewId and approved=true | 202 run ID and state
GET /runs/{id} | none | 200 state, frozen IDs, outcomes, findings, trace, history matches and gate when complete
GET /runs | repositoryId, offset, limit | 200 paged history
POST /benchmarks | bundled suite ID and approved=true | 202 job ID
GET /benchmarks/{id} | none | 200 state, trial rows and derived metrics
GET /runs/{id}/report | format=json or md | 200 sanitized attachment for completed run

State transitions queued → running → complete, error or interrupted. Poll each second until terminal. Reject a second concurrent job. Clear stale preview locally on edits. Atomically consume approval and verify snapshot bindings on server. Unknown IDs never fall back to latest.

Errors use {code, field, safeMessage, retryable}. 400 malformed, 403 origin/token/approval, 404 missing, 409 busy/stale/incomplete download, 413 too large, 422 invalid revision or schema, 500 internal. Show a corrective action without stack traces. A failed Git read during evaluation yields Unverified for dependent checks. A failed transaction leaves no downloadable success.
