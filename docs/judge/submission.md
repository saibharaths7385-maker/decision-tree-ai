# DecisionTrace AI

Every AI Decision Must Be Accountable.

## Project summary

A coding agent says a change is complete. Can the reviewer show why it is safe to merge? DecisionTrace AI is a local application that checks committed Git changes against explicit requirements. A reviewer previews the rules and approves a read. The tool compares baseline and candidate evidence, highlights protected changes and separates failed checks from missing evidence. Imported agent claims are advisory. The application does not access hidden reasoning or execute code from the reviewed repository.

## Demo in 70 seconds

1. Launch the app and use **judge / trace** to select the synthetic fixture. These public demo details provide no access control.
2. Inspect the unsafe commit’s four completion claims. Preview and approve an independent verification.
3. Explore the login regression. Four of nine requirements pass, three fail and two remain unverified. Two claims are contradicted and one workflow change violates policy.
4. Verify the corrected commit against the same baseline and rules. All nine requirements pass. Compare the five newly verified outcomes and export a review brief.

## What the results establish

In the settings benchmark, syntax-only checks achieved 37.5% accuracy. DecisionTrace and a matched control each achieved 100% on the same eight synthetic scenarios repeated twice. Extra rules explain the difference from syntax-only inspection. This small sample does not establish gains over equivalent rules or general developer productivity.

## How Codex contributed

Codex helped turn failure scenarios into acceptance criteria, implement the Git object reader and dashboard, diagnose Windows path handling, run Chromium workflows and package the executable. [Session records](../evidence/codex-session-log.md) preserve the work, failures and limits. Model and reasoning effort settings require independent confirmation.

## Review links

- [Repository](https://github.com/saibharaths7385-maker/decision-tree-ai)
- [Windows releases](https://github.com/saibharaths7385-maker/decision-tree-ai/releases)
- [Captioned walkthrough](walkthrough.mp4)
- [Presentation](DecisionTrace-AI.pdf)
- [Evidence index](../evidence/lifecycle-tracker.md)
- [Live pull request and policy check](https://github.com/saibharaths7385-maker/decision-tree-ai/pull/1)
- [Physical-device checklist](../04-product/device-check.md)

## Limits

Use trusted local clones. The Windows executable is unsigned. Installed speech support varies by browser. The checks cover explicitly mapped behavior and cannot prove arbitrary software correctness. Offline technical exports preserve original terminology. Official workshop-stage labels remain unconfirmed.
