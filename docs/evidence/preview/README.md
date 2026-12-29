# Judge preview • 29 December 2026 UTC

[Release v0.9.0](https://github.com/saibharaths7385-maker/decision-tree-ai/releases/tag/v0.9.0) was built from 07fcbcc. [Windows and Ubuntu run](https://github.com/saibharaths7385-maker/decision-tree-ai/actions/runs/52596685758). The later presentation and evidence commit adds no application runtime changes.

| Area | Reproduction | Observation |
|---|---|---|
| R02 acceptance drafts | python -m unittest test_draft | Seven strict forms include absence, unchanged files, quoted text and typed comparisons. A malformed batch fails before save. [Draft screen](draft.png) |
| R05, R06, R15 review history | PYTHON=.venv/bin/python node tools/check_preferences.cjs | Replayed a blocked pair with new approval and no claims. Changing the contract disabled replay. [Browser log](browser.txt) |
| R09, R11, R12 packaging | python -m unittest and python tools/build_release.py | 88 Windows tests passed. [Linux](python.txt) passed 87 with the Windows junction test skipped. Windows built, extracted and ran both scenarios and 96 synthetic trials. |
| R16, R18 interface | node tools/test_review.mjs | [18 tests](javascript.txt) include guide label coverage across eight locales. Label completeness does not establish translation quality. |
| R03, R07, R17 merge policy | python -I tools/check_change.py with --approve-read | [Two local comparisons](changes.txt) passed all four product rules. The workflow modification blocked the second. No live PR was opened. |
| R19, R20 demonstration | [Walkthrough](../../judge/walkthrough.mp4) and [presentation](../../judge/DecisionTrace-AI.pdf) | The settings benchmark had 48 synthetic trials. Syntax achieved 37.5% decision accuracy. DecisionTrace and matched control both achieved 100%. No productivity or superiority claim. |

The public Windows ZIP was downloaded after publication. SHA-256 and ZIP integrity passed. Expected digest for this version: 2f555bca853bdb88cedc9fee257a274069eaeb0cfd31acd436162a6cb5f531e3. The checksum cannot authenticate an unsigned executable.

## Reproduce the walkthrough

Use Node, Playwright, Chromium at /usr/bin/chromium, Python 3.12 with project requirements and FFmpeg with drawtext. Create an empty output directory, then run from the repository root:

    SHOTS=/tmp/trace-tour PYTHON=.venv/bin/python node tools/capture_tour.cjs
    python tools/render_tour.py /tmp/trace-tour walkthrough.mp4

The silent MP4 displays fourteen real Chromium captures for five seconds each. The timing is editorial. The synthetic fixture supplies claims and actions. No live coding agent is connected.

## Limitations

This is a public demonstration on trusted local clones. Voice navigation requires on-device speech support and an installed language pack. Spoken recognition, physical microphone hardware, native Windows desktop interaction and assistive technology remain unverified. Technical instructions and statement grammar use English. The first PR review job requires a PR whose base already contains the workflow and policy. Protected workflow changes are intentionally flagged. A failing check alone does not enforce branch protection. The competition's official lifecycle labels and model settings still require independent confirmation.
