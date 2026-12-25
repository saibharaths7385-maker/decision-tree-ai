# Stage 2 decisions · proposed

- ADR01 — User review supersedes the CLI-only scope. Browser workflows and two report formats are essential. Keep the core independent from Flask to preserve deterministic testing.
- ADR02 — Extend S01 D02 with file, text and configuration checks. Keep D01 committed snapshots and D03 advisory events. Defer external test reports because a passing upload can be stale or forged.
- ADR03 — SQLite adds local failure history without a service. A single writer limits concurrency and keeps approvals serial.
- ADR04 — Preserve S01 D04 offline release and D05 three-arm comparison. Require actual dashboard metrics, explicit fixture labels and unknown metadata.
- ADR05 — Support developer-owned local clones only. Use object reads, reject unsafe topology and bind each approval to immutable inputs. This narrows repository support to protect the host.

Review after the first Windows workflow. If delivery slips, remove optional imports and visualization polish first. Keep all eight functional views and fail-closed decisions.
