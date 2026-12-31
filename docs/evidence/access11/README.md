# Review workspace 0.11

[Pull request 2](https://github.com/saibharaths7385-maker/decision-tree-ai/pull/2) · [Verified PR checks and artifact](https://github.com/saibharaths7385-maker/decision-tree-ai/actions/runs/53050064591) · [Synthetic PDF](summary.pdf) · [RTL capture](rtl.png) · [Claim results](judge5.png) · [Guide](judge7.png)

## Changes and evidence

Area | Implementation | Checks
---|---|---
P1 R02 AC02 T02 | draft.py, seven additional controlled patterns | test_draft.py checks equivalence, unsafe paths and invalid values
P3 R08 R16 AC08 AC16 T08 T16 | reports.py and app.py, alias-only PDF | test_product.py checks repository isolation. Chromium downloaded a PDF, Poppler extracted the review text
P4 R15 AC15 T15 | app.py repository-scoped history cursor | test_product.py and tools/check_access.cjs with eleven synthetic decisions
P1 R18 AC18 T18 | language dictionaries, offline help and RTL layout | tools/test_review.mjs, tools/check_preferences.cjs and tools/check_access.cjs
P1 R19 AC19 T19 | workspace shortcuts, import hints and coverage | test_core.py checks imports and unavailable cache. Chromium switched between two disposable roots and back
P2 R17 AC17 T17 | trusted PR policy and optional active-editor viewer | PR 2 passed Ubuntu, Windows and review checks. tools/test_extension.cjs covers bounded input, aliases, unsupported formats and redaction

Linux tests on the updated app passed 105 Python cases with one Windows-only skip, plus 64 dashboard JS tests and four VS Code parser tests. The dependency check used pip-audit -r requirements-build.txt in a separate environment and returned no known vulnerabilities. This is point-in-time package evidence only. The PR review artifact was retrieved via the GitHub connector after direct CLI artifact storage access was denied. The same local policy reported four verified requirements and zero policy findings.

## Boundaries

- All 18 locale selections were exercised on entry. The ten extended catalogs cover navigation, core actions, decisions, the offline guide and four judge controls. Additional technical text falls back to English. No native-speaker sign-off. Chromium accessibility snapshots reported a main heading on each view. This is not screen-reader or WCAG certification.
- Only already cached candidate Python and JavaScript files associated with assertions are scanned for simple imports. Hints are limited to 128 edges and 262144 source characters. Comments, aliases and dynamic imports can produce incorrect or missing hints. They never affect decisions. File mapping counts are requirement coverage, not test line coverage.
- Agent comparisons show supplied metadata for comparable reviews. No attribution, intent or model ranking is inferred. Review timelines display commit pairs in review order. The last ten full reviews load initially, with optional pages through fifty. A new run resets the window.
- The optional extension is local and unsigned. Read its [guide](../../../tools/vscode/README.md). Physical Windows, acoustic recognition, human demo timing, a trusted code signing certificate and official contest stage mapping remain outside this validation.

## Reproduce

Run python -m unittest, node tools/test_review.mjs and node tools/test_extension.cjs. With Chromium and Playwright installed, set PYTHON to the project interpreter and SHOTS to an empty temporary directory. Run node tools/check_preferences.cjs and node tools/judge.cjs. Run node tools/check_access.cjs with two disposable local Git paths to exercise root switching. The viewer can be packaged in tools/vscode with vsce package --no-dependencies --skip-license. Use a separate test profile.

VS Code CLI installation succeeded in a disposable Linux user profile. Editor command interaction remains separate from CLI installation.
