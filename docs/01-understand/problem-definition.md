# When is a change ready?

A contributor asks an agent to disable debug mode while preserving login policy. The agent reports success and the build passes. A reviewer still needs to know which revision was checked, whether login changed and whether the agent edited a protected workflow. This is a hypothetical case.

- P1 — Missing or stale checks can let incomplete work ship.
- P2 — Out-of-scope changes and unsafe verification can put the developer's machine or release at risk.
- P3 — Claims detached from evidence can mislead reviewers or expose private logs.
- P4 — A failing check without a baseline can blame the wrong change.
- P5 — Cost, setup and irreproducible comparisons can prevent adoption or mask wasted effort.

Hypothesis: a reviewer who declares checks before review can detect more unsafe completions with an explicit evidence table. Measure false approvals and review overhead. Frequency, willingness to configure checks and net benefit remain unknown.
