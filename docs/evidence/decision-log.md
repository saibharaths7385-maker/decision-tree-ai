# Decisions · S01 · 2026-12-25 UTC

- D01 — Prefer two commits to working tree snapshots for replayability. Uncommitted work requires a later review.
- D02 — Use reviewer-defined JSON assertions and path policy to fit a solo five-day build. This sacrifices behavioral test coverage and broad language support.
- D03 — Keep imported claims advisory. Manual input costs time but needs no privileged agent integration.
- D04 — Use a runnable local release to avoid hosting private data. Windows compatibility remains unmeasured.
- D05 — Compare matched checks alongside baseline to disclose coverage bias. Do not claim productivity gains.
- D06 — Preserve history locally with a GitHub noreply address because public creation was denied and the configured email is personal.

## S02 · 2026-12-25 UTC

Participant conditionally accepted S01 and rejected CLI-only delivery. [ADR01–ADR05](../02-design/architecture-decisions.md) record dashboard, broader assertions, dependency and persistence changes. S01 decisions remain historical. External test imports deferred. Windows feasibility still requires measurement.

## S03 · Core implementation

Use launcher-approved roots and committed snapshots even when the worktree has edits. Keep latest contracts and frozen safe result records locally. A single synchronous lock and short-lived approvals simplify the first build. The API uses POST actions under /api/v1 instead of the proposed job queue. Groups are multiple checks linked to one requirement. Reject empty imported contracts but permit empty local drafts. Defer three-arm benchmarks, semantic similarity, event history and external test imports.

## S04 · internal product completion

Keep the same baseline and rule set across the two guided candidates. Replace the previously unmapped owner review demonstration with a testable health assertion. Distinguish supplied claims from deterministic checks. Retain approved event metadata only on opt-in. Keep file contents out of exports. Prefer a per-run evidence ZIP over exporting all history. Defer raw diffs and external result integrations. Keep first-pass measurements even when timing order changes.

## S05

Cross-check changed paths against both trees before allowing verification. Reject ambiguous Windows components and changed launch roots. Keep Linux validation separate from Windows execution. Retain the two archived Stage 4 campaigns and check their arithmetic independently.

## S06

Retain the original settings suite. Freeze eight additional release cases separately. Compare the old and new engine with identical Git objects and alternating order. Cache only validated complete batch responses. Use per-object fallback for oversized, unsupported or incomplete batches. Keep small inputs on the original path. Distinguish engine speed from the cost of equivalent manual checks.

2026-12-29 UTC · Draft statements reject unsupported wording instead of inventing intent. Replay excludes prior claims and requires approval. Voice navigation requires local recognition, never approves checks and falls back to keyboard shortcuts. PR checks use base-branch rules. Release publication is a manual main-only job after the test matrix.

2026-12-31 · Keep supplied test counts advisory because revision labels can be forged. Group health by repository, baseline and contract to avoid misleading trends. Require new approval for each replay. Treat a missing assertion as insufficient even when the original run is repeatable. Copy aliases instead of raw paths to reduce disclosure. Preserve the previous release and its documentation.
