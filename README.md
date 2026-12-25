# DecisionTrace AI

**Every AI Decision Must Be Accountable.**

Internal Stage 2 · Architecture and Technical Design · documentation only. No runnable application or benchmark results yet.

The proposed offline tool compares a Git change with reviewer-defined requirements. A report separates observed changes, supplied claims and independently checked outcomes. For example, a correct theme update can still be blocked by an unrelated workflow edit.

Start with the [problem](docs/01-understand/problem-definition.md), [scope](docs/01-understand/scope.md), [requirements](docs/01-understand/requirements.md) and [acceptance tests](docs/01-understand/acceptance-criteria.md). Review the [benchmark](docs/01-understand/benchmark-plan.md), [schedule](PLANS.md) and [evidence tracker](docs/evidence/lifecycle-tracker.md).

Participant-supplied submission goals include public Git history, AGENTS.md, a Codex Evidence Pack and a runnable release. The proposed release targets Windows, 8 GB RAM and ₹0 additional API spend.

## Current design

The [interactive dashboard](docs/02-design/ui-design.md) is required for release. Select a local Git revision pair, approve bounded file, text and configuration checks, inspect regressions and download sanitized JSON and Markdown. See the [architecture index](docs/02-design/architecture.md) and [test plan](docs/02-design/test-strategy.md). Stage names remain provisional.
