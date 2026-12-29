# Internal scope and acceptance

A developer reviewing an agent-generated patch needs to know whether a completion statement survives independent checks. A valid configuration can still disable login. A test run alone rarely explains how each requested change was checked. This project connects an explicit contract to a pair of snapshots, then audits user-supplied claims. The core hypothesis is that such evidence improves review decisions. No user study has established this.

## Design

Waitress serves Flask and local assets. The server owns launch-approved roots, Git reads, one-use tickets and SQLite. The JS engine is shared by the browser dashboard, synthetic sample and tests. Browser evaluation makes the zero-install sample possible and puts the browser inside the trust boundary. No Node build step or model calls. A hosted service would need a different isolation and authentication design.

## Acceptance matrix

|Requirement|Acceptance check|Evidence or pending check|
|---|---|---|
|R01 Git|AC01 two pinned revisions, no checkout|test_app.py pending|
|R02 contracts|AC02 reject invalid paths, pointers and duplicate IDs|tests.js|
|R03 scope|AC03 deny beats allow, examine both rename paths|engine tests plus manual review|
|R04 events|AC04 valid timestamp, unique ID, known links|browser pending|
|R05 approvals|AC05 altered, expired and replayed tickets rejected|test_app.py pending|
|R06 trends|AC06 regression, lost, resolved, persistent|tests.js|
|R07 decision|AC07 empty checks cannot pass|tests.js|
|R08 reports|AC08 restricted per-check history|download pending|
|R09 execution|AC09 fixed Git commands and bounded reads|inspection only|
|R10 privacy|AC10 no raw file text in evidence|manual validation pending|
|R11 Windows|AC11 launch via batch file|pending|
|R12 release|AC12 fresh extraction and clean install|pending|
|R13 assertions|AC13 test nine modes and typed JSON|tests.js|
|R14 claims|AC14 six audit classifications|tests.js|
|R15 recurrence|AC15 exact signatures across runs|deferred|
|R16 downloads|AC16 JSON and Markdown readable|pending|
|R17 boundaries|AC17 Host, Origin, token checks|test_app.py pending|
|R18 navigation|AC18 eight responsive views|template smoke only|
|R19 demonstration|AC19 blocked then approved|in-memory passed, Git pending|
|R20 comparison|AC20 48 trial rows and matched control|in-memory passed, Git pending|

## Release gates

First verify clean installs and Git-backed scenarios on Windows and Linux. Check responsiveness, keyboard navigation and export contents. Profile a 100-file fixture with 10 checks against 10 seconds and 512 MiB targets. Next harden repository metadata, request validation, per-run deadlines, approval invalidation across tabs, numerical precision, report provenance and local deletion. Defer automatic telemetry, historical signatures, managed deployment and consolidated bundles.

## Research pointers

Earlier public search excerpts informed the use of task-specific evaluation and observable review artifacts. These are reference links, not evidence of a competitive advantage.

- [OpenAI evaluation practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices)
- [OpenAI Codex](https://openai.com/index/introducing-codex/)
- [GitHub continuous integration](https://docs.github.com/en/actions/get-started/continuous-integration)
- [Langfuse tracing](https://langfuse.com/academy/tracing)

Google reliability guidance, workshop labels and official judging rules need independent confirmation.
