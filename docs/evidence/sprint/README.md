# Competition evidence index

Application build bb8424c. [Session records](../codex-session-log.md) · [internal lifecycle](../lifecycle-tracker.md) · [public sources](research.md) · [decision history](../decision-log.md) · [model log](../model-selection-log.md)

## Readiness against participant-supplied criteria

Criterion | Weight | Delivered and improved | Evidence | Unresolved
---|---:|---|---|---
Lifecycle | 30 | Requirements through delivery with a new release comparison | [Internal stages](../lifecycle-tracker.md), coverage below | Official names, deadline and eligibility unconfirmed
Codex capability fit | 25 | Git inspection, shell, deterministic trials, browser automation, report generation, CI | [Guide](judge1.png), [session](../codex-session-log.md) | Physical devices unavailable
Model discipline | 20 | Local rule evaluation and documented choices | [Effort record](../model-selection-log.md) | Requested Extra High. No verified selector, token count or cost log
Engineering | 15 | Replay comparison, history, imports, two explicit approvals | [Tests](python.txt), [browser evidence](judge10.png), [CI](https://github.com/saibharaths7385-maker/decision-tree-ai/actions/runs/53043862086) | Unsigned preview, no accessibility certification
Originality | 10 | Claim audit, linked correction guidance and independent control | [Graph](judge7.png), [raw trials](results.json) | Matched rules tie accuracy. No superiority claim

## Validation and limitations

Linux Python 3.12 ran 101 tests with one native junction skip. Node passed 53 tests. [Python](python.txt) · [JavaScript](javascript.txt). These are suite results. The mapping below describes coverage, not acceptance certification. AC01 originally mentioned dirty trees. The application compares committed objects and does not inspect working edits.

Chromium with temporary profiles ran tools/check_preferences.cjs, tools/judge.cjs and tools/capture_tour.cjs. Both demos, advisory CI upload, report matching, replay, settings and navigation passed. A stale text selector failed after the contract warning changed and passed after bb8424c. Judge Mode reached a downloaded approved JSON in 2.582 seconds under automation. The 70-second video is edited from a separate screenshot run. Neither measures human reading time.

The judge test visited all eight views at 320, 360, 390, 768, 1024, 1280, 1366, 1440 and 1920 CSS pixels. No document width overflow was logged. CSS zoom at 100, 125, 150 and 200 percent checked reference control visibility on Evidence Pack only. Browser-native zoom, complete keyboard and screen reader audits remain open. Eight dictionaries cover English, Hindi, Telugu, Tamil, Kannada, Spanish, French and German. Tests check nonempty entries. Guide prose, errors, remedies and reports remain partly English. No linguistic certification. Microphone tests used synthetic audio, simulated recognition and denial. See the [hardware checklist](../../04-product/device-check.md).

## Release holdout

[e53ef7e labels](holdout.json) were committed before evaluation. Run python -m tools.holdout in a disposable source copy. Each of 12 synthetic cases has two passes with reversed arm order. Each arm sees identical commits. The [initial run](no-psutil.json) lacked memory telemetry. The [profiled repeat](results.json) used psutil. Do not pool the repetitions as independent cases. Earlier [96 trials](../stage6/README.md) remain separate.

Arm | Accuracy | False approval | False block | Precision | Recall | Median ms | Peak sampled RSS bytes
---|---:|---:|---:|---:|---:|---:|---:
Parse | 33.33% | 16/18 | 0/6 | 100% | 11.11% | 23.553 | 16564224
DecisionTrace | 100% | 0/18 | 0/6 | 100% | 100% | 32.924 | 15101952
Matched | 100% | 0/18 | 0/6 | 100% | 100% | 27.485 | 15093760

Detection treats blocking an unsafe case as positive. Each arm recorded zero operational errors and zero decision disagreements. Sampled memory may miss peaks. These binary decisions do not record a distinct Unverified rate. Invalid JSON returns early in the lab. Claim handling is tested separately. No population intervals are inferred from handpicked cases. The matched control was faster. The value shown here is traceability, not an accuracy advantage over equivalent rules.

## Security review

Use trusted launcher-selected local clones. Host, origin, session token, bounded Git reads, timeouts, parameterized SQL, approval expiry and replay, traversal, export filters, spreadsheet safety and repository isolation have regression coverage across the existing suites. The new history deletion clears reviews and failure memory for one repository, invalidates approvals and retains the contract and separate events. This is logical deletion, not forensic erasure. No imported code is executed. Test envelopes self-declare a revision. Treat them as advisory and use sanitized files only. The copy action uses fixed instructions and generated aliases. OS clipboard history may persist. Public demo entry is not authentication. Malicious Git metadata and unknown credentials are outside the protection guarantee. No live dependency vulnerability audit or security certification is claimed.

## Traceability

See [requirements](../../01-understand/requirements.md) and [acceptance criteria](../../01-understand/acceptance-criteria.md). The commit column points to an implementation or the existing baseline snapshot.

Problem | Requirement | Criterion | Test | Implementation | Coverage | Commit
---|---|---|---|---|---|---
P1 | R01 | AC01 | T01 | repository.py | test_core.py | 5d76c77
P1 | R02 | AC02 | T02 | contract.py | test_core.py | 5d76c77
P2 | R03 | AC03 | T03 | engine.py | test_hardening.py | 5d76c77
P3 | R04 | AC04 | T04 | audit.py | test_product.py | 5d76c77
P1 | R05 | AC05 | T05 | app.py | test_core.py | 5d76c77
P4 | R06 | AC06 | T06 | engine.py | test_core.py | 5d76c77
P1 | R07 | AC07 | T07 | engine.py | test_core.py | 5d76c77
P3 | R08 | AC08 | T08 | reports.py | test_product.py | 5d76c77
P2 | R09 | AC09 | T09 | repository.py | test_hardening.py | 5d76c77
P3 | R10 | AC10 | T10 | app.py | test_hardening.py | 5d76c77
P5 | R11 | AC11 | T11 | setup.bat | .github/workflows/verify.yml | 5d76c77
P5 | R12 | AC12 | T12 | tools/check_release.py | tools/check_release.py | 5d76c77
P1 | R13 | AC13 | T13 | engine.py | test_core.py | 5d76c77
P3 | R14 | AC14 | T14 | audit.py | test_product.py | 5d76c77
P4 | R15 | AC15 | T15 | app.py | test_product.py | 5d76c77
P3 | R16 | AC16 | T16 | reports.py | tools/check_preferences.cjs | 5d76c77
P2 | R17 | AC17 | T17 | app.py | test_hardening.py | 4cb45e6
P1 | R18 | AC18 | T18 | static/ui.js | tools/judge.cjs | 7dd65d0
P1 | R19 | AC19 | T19 | static/ui.js | tools/check_preferences.cjs | 7dd65d0
P5 | R20 | AC20 | T20 | laboratory.py | tools/holdout.py | 1a6245d

## Publication

[Application checks](https://github.com/saibharaths7385-maker/decision-tree-ai/actions/runs/53043853171) and the [release workflow](https://github.com/saibharaths7385-maker/decision-tree-ai/actions/runs/53043862086) passed for bb8424c. [Windows x64 preview](https://github.com/saibharaths7385-maker/decision-tree-ai/releases/tag/v0.10.0) is unsigned. The PR-only summary step awaits a new pull request. Prior PR results predate it. The earlier pitch layout and updated capture workflow are maintained in [judge materials](../../judge/sprint/README.md).
