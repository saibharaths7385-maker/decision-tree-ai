# Alternatives at review time

See [sources](research.md). Comparisons concern documented workflows and proposed positioning.

Alternative | Existing value | Proposed addition
---|---|---
Codex | Runs tests and cites actions | Recheck a reviewer-owned contract independently of the agent's conclusion
GitHub Actions | Automates builds and checks | Show each unmet requirement locally before pushing and distinguish existing failures
Langfuse | Explains observable execution through traces | Relate optional events to the exact change and keep claims separate from check outcomes
Manual checklist and Git diff | Flexible human interpretation | Repeat the same path policy and assertions across revisions

A custom CI script could implement the same rules. The proposed advantage is a reusable offline review record with explicit unknowns. Validate its value against setup time. No market exclusivity claim.
