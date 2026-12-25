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
AC08 | R08 | T08 | For two requirements show both revision aliases, contract digest, each check ID, outcome, reason, scope and overall decision. A claim alone never verifies.
AC09 | R09 | T09 | With hooks, external diff settings and a symlink fixture, execute zero repository commands or link targets. Reject inputs over 1 MiB per checked blob and mark incomplete scans blocked.
AC10 | R10 | T10 | Seed a secret marker in content, event text and paths. Find zero occurrences in reports, diagnostics and retained logs. Observe zero outbound connections offline.
AC11 | R11 | T11 | On Windows with 8 GB RAM run a 100-file fixture with 10 assertions three times without credentials or GPU. Target each run under 10 seconds and peak process tree below 512 MiB.
AC12 | R12 | T12 | From a fresh extraction follow README to reproduce all eight fixture decisions twice with identical labels per arm and publish raw sanitized outcomes including errors.

Use disposable synthetic repositories. Compare Git status before and after, capture process and network observations separately and preserve failure output only after sanitization. A missing measurement stays pending.

## Stage 2 additions · planned

Criterion | Requirement | Test | Setup and expected observation
---|---|---|---
AC13 | R13 | T13 | Existing text containing x passes presence and fails absence. Missing file passes fileAbsent and fails fileExists. JSON null passes existence. Changed mode fails unchanged. Malformed config stays Unverified.
AC14 | R14 | T14 | Import three reversed events. Show UTC order, direct ID, path hint and missing link distinctly. Retain supplied effort and null missing model. No verdict changes.
AC15 | R15 | T15 | Restart after fail/pass/fail. Same signature shows recurrence. Changed literal shows only similarity. A second repository shows neither.
AC16 | R16 | T16 | Download both formats and compare all aliases, outcomes and reasons. No raw canary appears. Interrupted run cannot export.
AC17 | R17 | T17 | Reject foreign Host, cross-origin write, bad token, replay, parent path and drive path. Block a sensitive rename even under an allowed prefix.
AC18 | R18 | T18 | At 360 and 1280 px reach all eight views by keyboard, perform each primary action and see empty, loading and recoverable error states. Counts equal frozen rows. Fixture badge persists.
AC19 | R19 | T19 | Reject invalid root and revision. Show both names of an exact rename. Create, export contract via version read, reimport and edit a rule. Old approval fails. Fresh run reflects edit.
AC20 | R20 | T20 | Display 48 labeled trials. Recompute all four rates from rows per arm and repeat. Flag disagreement, show measured times and unavailable memory explicitly when unsupported.
