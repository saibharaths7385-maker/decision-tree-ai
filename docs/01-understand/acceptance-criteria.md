# Proposed acceptance tests

Each row defines one criterion and its planned test scenario. None executed. See [requirements](requirements.md).

Criterion | Requirement | Test | Setup and expected observation
---|---|---|---
AC01 | R01 | T01 | On a clean fixture list one addition, edit and deletion exactly. Reject missing revisions and dirty trees without changing status.
AC02 | R02 | T02 | Accept two distinct IDs. Reject empty contracts, duplicate IDs and unknown checks before evaluation.
AC03 | R03 | T03 | Moving a protected file into an allowed folder blocks approval. A sibling prefix also blocks. Deny wins on overlap.
AC04 | R04 | T04 | Show a supplied completion claim as reported. A missing feed shows unknown attribution. Neither changes a verdict.
AC05 | R05 | T05 | After approval compare a typed scalar at a key against a literal. Match passes, mismatch fails, unreadable data stays unknown. Declining runs zero assertions.
AC06 | R06 | T06 | Across pass→fail, fail→fail and unknown→fail flag only the first as regression. Show all three failures.
AC07 | R07 | T07 | Two passes verify. One failure overrides unknown. Missing, skipped or stale evidence alone leaves unverified. Only all verified with clean scope permits sign-off.
AC08 | R08 | T08 | For two requirements show both commit IDs, contract digest, each check ID, outcome, reason, scope and overall decision. A claim alone never verifies.
AC09 | R09 | T09 | With hooks, external diff settings and a symlink fixture, execute zero repository commands or link targets. Reject inputs over 1 MiB per checked blob and mark incomplete scans blocked.
AC10 | R10 | T10 | Seed a secret marker in content, event text and paths. Find zero occurrences in reports, diagnostics and retained logs. Observe zero outbound connections offline.
AC11 | R11 | T11 | On Windows with 8 GB RAM run a 100-file fixture with 10 assertions three times without credentials or GPU. Target each run under 10 seconds and peak process tree below 512 MiB.
AC12 | R12 | T12 | From a fresh extraction follow README to reproduce all eight fixture decisions twice with identical labels per arm and publish raw sanitized outcomes including errors.

Use disposable synthetic repositories. Compare Git status before and after, capture process and network observations separately and preserve failure output only after sanitization. A missing measurement stays pending.
