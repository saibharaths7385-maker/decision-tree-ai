# DecisionTrace AI

**Every AI Decision Must Be Accountable.**

Judge preview · Eight local views including the Requirement Evidence Graph, Completion Claim Audit and Benchmark Laboratory.

[Guided demo](docs/04-product/demo-guide.md) · [Lab methodology](docs/04-product/benchmark-methodology.md) · [Limitations](docs/04-product/known-limitations.md) · [Development evidence](docs/evidence/codex-session-log.md)

[Download Windows x64](https://github.com/saibharaths7385-maker/decision-tree-ai/releases/download/v0.11.0/DecisionTrace-Windows-AMD64.zip) · [70-second walkthrough](docs/judge/sprint/walkthrough.mp4) · [Pitch deck](docs/judge/sprint/Pitch.pdf) · [Testing evidence](docs/evidence/sprint/README.md)

![Review findings from the unsafe synthetic commit](docs/evidence/access11/judge5.png)

## New in the 0.11 preview

- Compare supplied agent metadata for two reviews under the same contract and baseline. Expand the revision timeline or download a one-click PDF summary from Evidence Pack.
- Launch with multiple trusted repository paths to switch workspaces. View requirement mapping coverage and optional inferred Python or JavaScript import links. Inferred links never grant a pass.
- Try **Require file guide.md**, **Forbid file debug.log**, **Keep LICENSE unchanged**, **Set /debug in settings.json to false**, **Require /login in settings.json**, **Ensure README.md contains "Setup"** or **Ensure README.md excludes "TODO"**. Review the draft before accepting it.
- The language selector now includes Malayalam, Marathi, Bengali, Gujarati, Punjabi, Portuguese, Japanese, Korean, Simplified Chinese and Arabic. Use Offline help for a local guide. The expanded catalogs keep some technical vocabulary and detailed explanations in English.

[Validation and limits](docs/evidence/access11/README.md) · [VS Code viewer guide](tools/vscode/README.md) · [Download VSIX 0.11.1](https://github.com/saibharaths7385-maker/decision-tree-ai/raw/refs/heads/main/docs/downloads/DecisionTrace-0.11.1.vsix) · [VSIX checksum](docs/downloads/DecisionTrace-0.11.1.vsix.sha256) · [PDF example](docs/evidence/access11/summary.pdf)

The linked presentation, completion report and video document the earlier 0.10 sprint.

**Find a requirement** with Ctrl+K or Command+K, then press Enter. Use the findings filters to isolate regressions, evidence gaps or contradicted claims. Select a status alongside the coverage chart to jump to matching results. After a correction, the dashboard highlights newly verified requirements from the most recent comparable review.

[Approved review](docs/evidence/frontend/corrected.png) · [Mobile layout](docs/evidence/frontend/mobile.png) · [Frontend validation](docs/evidence/frontend/README.md)

[Project summary](docs/judge/submission.md) · [Live pull-request validation](docs/evidence/final-review/README.md) · [Physical device checks](docs/04-product/device-check.md)

Select **Start Judge Demo** to inspect the claims, preview the unsafe commit and approve a read. Follow the graph to the suggested correction. Approve the corrected review separately and download the result. This is a synthetic scenario. The public demo login does not authenticate users.

[Completion report](docs/judge/sprint/Completion.pdf) · [Presenter guide](docs/judge/sprint/README.md) · [Evidence index](docs/evidence/sprint/README.md) · [Release checks](https://github.com/saibharaths7385-maker/decision-tree-ai/actions/runs/53043862086)

## How a decision is made

```mermaid
flowchart LR
  A[Git snapshots] --> B[Preview]
  C[Requirement contract] --> B
  B --> D[One-use approval]
  D --> E[Rule and policy checks]
  E --> F[SQLite review]
  F --> G[Evidence graph and exports]
  H[Supplied claims] --> I[Claim comparison]
  E --> I
```

The [new 72-trial evaluation](docs/evidence/sprint/results.json) compared the same synthetic commits twice in opposite workflow order. Syntax checks reached 33.33% accuracy. DecisionTrace and equivalent matched checks reached 100%. Matched checks ran faster. These results apply to the selected cases only.

## Evidence Pack and replay

Choose a reference review to filter the ten most recent local runs by baseline, contract, date, requirement alias and status. Replay from Overview loads saved revisions and requests fresh approval. The comparison excludes claims, timing and historical counters. Missing evidence cannot prove reproduction. Delete review history removes saved reviews and failure records for this repository. Export first.

For advisory test counts, use a sanitized JSON envelope with the full selected candidate hash in revision, a format and a report. For ci, report is an array of passed, failed, skipped or error strings. For pytest, supply an object with a tests array of outcome objects. For junit, supply a plain XML string without directives, DTDs, comments or declarations. At most 256 KiB and 2,000 cases. This counts individual cases only. It cannot detect omitted tests, authenticate a source or change a verdict.

```json
{"revision":"<full candidate hash>","format":"ci","report":["passed","failed"]}
```


## Portable Windows package

Check [GitHub Releases](https://github.com/saibharaths7385-maker/decision-tree-ai/releases) for a published judge preview. Download the Windows ZIP and checksum directly when available. For temporary builds, open [Verify DecisionTrace](https://github.com/saibharaths7385-maker/decision-tree-ai/actions/workflows/verify.yml), choose a successful main-branch push and download **DecisionTrace-Windows** under Artifacts. GitHub requires sign-in for these downloads. Artifacts expire after seven days. You can also build from source below.

1. Install a supported Git for Windows with Git on PATH. Python is bundled with the portable app.
2. Extract the artifact. Check the enclosed ZIP with PowerShell using `Get-FileHash .\DecisionTrace-Windows-AMD64.zip -Algorithm SHA256` and compare it with the adjacent checksum file. This checks file integrity only. The executable is unsigned.
3. Extract the inner ZIP completely. Keep the **_internal** folder beside **DecisionTrace.exe**. Launch the executable and keep the console open. It starts on loopback and requests the default browser. Use the displayed URL if the browser does not open. Press Ctrl+C to stop.
4. To use a different port or a trusted local repository, run `.\DecisionTrace.exe --port 8766 "C:\projects\my repo"` in PowerShell. Add `--no-browser` to suppress browser launch.

To build locally, install Python 3.12 with its launcher and Git, then run **build-windows.bat** in a terminal. The first build needs an internet connection. The ZIP appears in **dist** after live checks on a fresh extraction. A Linux build uses `python -m pip install -r requirements-build.txt` and `python tools/build_release.py` in a clean virtual environment. Build on the same operating system as your target.

Pull requests to main run tests on Windows and Ubuntu. A separate read-only review job uses the base branch’s engine and review-policy.json to inspect the proposed Git merge. That job never executes candidate code. The ordinary unit-test jobs do run the project tests. The four policy requirements check specific source markers and file presence. They cannot certify behavior. Workflow edits, sensitive files and paths outside the allowlist block the review. This check does not enforce branch protection. A separate manual main-only release job publishes the tested Windows ZIP and checksum when explicitly requested.

## Reviewer tools

- **Requirements → Draft checks** converts exact English acceptance statements into editable checks. Preview before adding them. Seven patterns are shown in the editor. Unsupported wording rejects the entire draft. No model or API is involved.
- **Overview → Verification timeline** shows the latest ten reviews. Replay uses the original Git pair and matching rules. It discards live session claims and events after confirmation, then requests fresh approval. Missing commits or changed rules prevent replay.
- **Settings → Hands-free navigation** uses an installed on-device speech recognition pack where supported. Say the exact menu label in the selected language. No remote fallback or voice approval. Alt+1 through Alt+8 switch views without audio. Translations cover the main controls and walkthrough. Technical details and statement syntax still use English.
- **CLI for trusted clones**. Run `python -I tools/check_change.py ROOT BASE_SHA CANDIDATE_SHA review-policy.json --approve-read` from this project. Supply full hashes and an approved contract. The command returns zero only for a passing decision. It neither writes history nor changes the reviewed clone.

## Judge access

Start the server below, then open **http://127.0.0.1:8765**. Use **judge** and **trace** or choose **Fill demo details**, then sign in. This public demo selector is not authentication. Use the separate workspace button for trusted clones passed at launch. Sign out from Settings to reload. Never expose this server to a network.

Use the gear for language, light/dark/system appearance, 80–150% text size and an optional microphone input test. The test uses a local meter, requests permission on demand and stops after 30 seconds or on close. It does not transcribe, save or transmit audio. The 18 interface languages cover sign-in, navigation, settings labels and key actions and outcomes. Technical instructions, detailed data and some messages remain English.

[Judge screenshots and test notes](docs/evidence/accessibility/README.md) · [Earlier standalone sample](offline-preview/sample.html) (extract the whole source archive before opening locally). The original Python app at the root is the main product.

## Try a complete review

1. Choose A · Unsafe and inspect the supplied claims. Preview the rules and approve the read. Open the evidence graph to see why login regressed.
2. Return to Overview, select B · Corrected, then preview and approve again. Select **See before and after**. Filter to changed outcomes to find the corrections.
3. Open **Review brief**. Save a PDF through the print dialog, download a script-free offline HTML brief, or get a Markdown pull-request checklist. These exports use saved aliases. Review anything you plan to share.
4. In Evidence Pack select **JSON**, then **Check JSON** on the same record. The browser compares your file byte for byte with the saved report. Formatting changes count. The selected file stays in the browser. This does not authenticate the person who produced it.
5. Compare any two of the last ten reviews with the same repository, baseline and contract. Claims are advisory and can differ independently of check results.

[Comparison example and validation](docs/evidence/review/README.md)

## Quick start

Install Python 3.12 and a current patched Git on PATH. Extract the ZIP first. On Windows run setup.bat once, then start.bat. To include a trusted local clone run `start.bat "C:\projects\my repo"` from a terminal. The script uses the Python launcher. If py is unavailable use the following commands in an activated virtual environment.

```sh
python -m pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:8765 and choose **Preview verification → Approve & run**. Open a result for details. Download the run under Evidence Pack. Press Ctrl+C to stop. No credentials needed. Dependencies must be installed before going offline.

For your own data run `python app.py "/path/to/repo"`. Additional positional paths enable more repositories. Only launch-approved roots are selectable in Repository Explorer. The terminal maps input order to opaque aliases. Compare two of the 50 most recent HEAD revisions. Uncommitted changes are ignored. Create a requirement, select an assertion, append it, then save. Set allowed paths before sign-off. Empty allow blocks all changed paths. A requirement without checks stays Unverified. Deleting the last requirement leaves an empty draft that cannot run.

Use the demo contract export as an import template. For Decision Trace, supply a JSON array such as

```json
[{"id":"E1","source":"agent","timestamp":"2026-01-01T00:00:00Z","action":"Reviewed configuration","file":"settings.json","requirementIds":["REQ-01"]}]
```

This is an example only. Add a matching full candidate hash in commit for reported requirement links. Optional model, agent, effort and explanation are supplied by the importer. Unavailable metadata stays unknown. Reports only retain allowlisted metadata and aliases. Contract exports are private configuration, separate from sanitized evidence. Never import credentials. Pattern filtering cannot recognize arbitrary secrets.

## Limits and troubleshooting

- Use developer-owned regular clones with trusted Git configuration. No arbitrary shell execution or checkout. This is not a sandbox for hostile Git metadata. Linked worktrees, alternate object stores and ambiguous Windows paths are unsupported.
- On port conflicts use `python app.py --port 8770` and the matching numeric loopback URL. Reload after restarts or stale approvals. One synchronous review runs at a time. If a check exceeds its budget, reduce input size. Text must be UTF-8 without NUL bytes.
- Latest contract and review history persist unencrypted in .decisiontrace/reviews.sqlite under LOCALAPPDATA or the home directory. Demo commits are recreated at startup. Evidence Pack loads ten reviews at a time up to fifty. Opt-in event persistence retains sanitized metadata. Clear events removes saved observations. Exact repeats compare assertion definitions and reason codes within a repository. Historical runs never prove new revisions.
- Run `python -m unittest -v` and `python tools/timing.py` for tests and an isolated 100-file timing probe. Optional memory sampling uses python -m pip install psutil before launching. The Windows runner tested both source and the packaged executable. Physical desktop validation is pending.

## Design history

The offline tool compares a Git change with reviewer-defined requirements. A report separates observed changes, supplied claims and independently checked outcomes. For example, a correct theme update can still be blocked by an unrelated workflow edit.

Start with the [problem](docs/01-understand/problem-definition.md), [scope](docs/01-understand/scope.md), [requirements](docs/01-understand/requirements.md) and [acceptance tests](docs/01-understand/acceptance-criteria.md). Review the [benchmark](docs/01-understand/benchmark-plan.md), [schedule](PLANS.md) and [evidence tracker](docs/evidence/lifecycle-tracker.md).

Participant-supplied submission goals include public Git history, AGENTS.md, a Codex Evidence Pack and a runnable release. The proposed release targets Windows, 8 GB RAM and ₹0 additional API spend.

## Current design

The [interactive dashboard](docs/02-design/ui-design.md) is required for release. Select a local Git revision pair, approve bounded file, text and configuration checks, inspect regressions and download sanitized JSON and Markdown. See the [architecture index](docs/02-design/architecture.md) and [test plan](docs/02-design/test-strategy.md). Stage names remain provisional.

## Stage 5 verification

In a Windows terminal run verify.bat from the extracted folder. It uses setup.bat if the virtual environment is missing. Elsewhere, after installing dependencies, run `python -m unittest -v` followed by `python tools/check_release.py`. The second command recalculates archived metrics, runs a temporary loopback server in an isolated profile, checks both demo gates and JSON reports, and attempts approval replay. Use --archive-only to skip live checks.

[Linux validation](docs/evidence/stage5/release.txt) · [Test log](docs/evidence/stage5/tests.txt) · [Browser checks](docs/evidence/stage5/browser.txt). Windows execution and native junction checks subsequently passed in [the judge preview](docs/evidence/sprint/README.md). Use trusted local clones. Directory identity checks cannot guarantee protection against concurrent local filesystem manipulation.

## Judge preview · Benchmark Laboratory

Select Settings or Release. Each button starts 48 isolated trials. Download JSON and CSV before switching suites. Settings reproduces the original eight cases. Release adds text, file absence, unchanged license and modification policy checks. [Results and reproduction](docs/evidence/stage6/README.md).

## Reviewing changes on main

Press Ctrl+K or Cmd+K to find a page or requirement. On Overview, select an outcome to filter the results. Use the review queue to inspect regressions, missing evidence and contradicted claims. After verifying the corrected demo, check the comparison with the earlier run.

Download the [latest source ZIP](https://github.com/saibharaths7385-maker/decision-tree-ai/archive/refs/heads/main.zip) for these controls. Earlier releases and walkthrough media may show the older layout.

**By file** appears in the Overview findings when unresolved checks have paths. Files with the most distinct affected requirements appear first. Expand a file and select a requirement to inspect its evidence. Unmapped requirements and policy findings remain in the main list.
