# Boundaries and data flow

Component | Input → output | Owns
---|---|---
Repository Intelligence | Launcher-approved directory and two commit IDs → immutable snapshot, change pairs and bounded blob reader | Only Git adapter and revision resolution
Requirement Intelligence | Form or JSON → validated versioned contract | Stable IDs, path rules, check mapping and edits
Decision Trace | Event upload and snapshot → timeline with provenance | Direct ID links and separate exact-path hints
Verification Engine | Contract and blob reader → per-side outcomes | Pure typed comparisons, aggregation and reasons
Regression and Failure Memory | Comparable results and prior runs → regressions and recurrence | SQLite history queries scoped to repository
Risk and Policy Engine | Changes and contract → findings and gate | Path validation, sensitive rules and output filtering
Dashboard | User input and API projections → linked views | Navigation, approval and display only
Benchmark Laboratory | Fixture manifest and three strategies → observations | Isolated fixture namespace, measurement and scoring
Evidence and Reporting | Frozen run → safe projection → JSON and Markdown | Both downloads from one projection

The service coordinates validation → snapshot → preview → approval → revalidation → evaluation → policy gate → history comparison → atomic persistence. Only the worker writes completed runs. Close pending work on shutdown as interrupted. A retry creates a new run. Never merge partial rows with a previous success. Benchmarks call the same evaluator and cannot populate user failure history.

A deleted file remains in the change list even when the candidate reader returns absent. A policy violation leaves other evidence inspectable. Selecting a finding navigates by run and check ID, without recomputing from a moving branch.
