# Version 1 records

All imports are UTF-8 JSON, maximum 1 MiB, depth 16. Reject duplicate keys, nonfinite numbers, unknown fields and incompatible schema versions. IDs use ASCII letters followed by up to 39 letters, digits, hyphens or underscores. Never recycle IDs within a contract lineage.

Record | Required fields and validation
---|---
Repository | server UUID, local canonical root, Git object format. Root stays in launcher memory. Persist an opaque local mapping for history
Snapshot | repository ID, base and candidate full commit hashes of matching format, ordered changes {kind A/M/D/R, oldPath?, newPath?, oldMode?, newMode?}, completeness
Contract | schema=1, id, revision positive integer, requirements[1..100] with unique id, title 1..160 and distinct checkIds, checks[0..500] with unique id, type and typed parameters, allow[] and deny[] of validated paths
Event | source enum user/agent/tool, UTC timestamp, input ordinal, kind enum edit/check/claim, commit hash, optional path and requirementId, optional model, effort, elapsedMs and tokens. Nonnegative integer measures, absent values null, max 1000 events
Run | UUID, snapshot, contract digest, engine version, approval UTC, state, start/end UTC, source user/fixture, gate and reasons
Outcome | run ID, side, requirement ID, check ID, status, reason code and opaque evidence ID. Unique by first four fields
Finding | run ID, rule ID, severity, file ID and reason code
Failure | run ID, repository ID, signature, requirement and check IDs
Trial | suite version, case, arm, repeat, decision, expected label, elapsedMs, peakBytes nullable, error code nullable

An empty check list means unmapped. Reject dangling references. Digest canonical sorted-key compact UTF-8 JSON with SHA-256. Include both commit IDs, repository ID, digest and engine version in the approval key. Editing creates a new contract revision. Events are frozen with the run and cannot modify outcomes.

Illustrative contract only

```json
{"schema":1,"id":"Theme","revision":1,"requirements":[{"id":"R1","title":"Dark theme","checkIds":["C1"]}],"checks":[{"id":"C1","type":"jsonEquals","path":"settings.json","pointer":"/theme","value":"dark"}],"allow":["settings.json"],"deny":[".github/"]}
```

SQLite stores immutable contract versions and run snapshots as JSON plus indexed outcomes, findings, failures and trials. Foreign keys enabled. Store only normalized event fields, never raw uploads or blobs. Keep local data outside repositories under the current user profile. No automatic cloud backup. Confirm before clearing history.
