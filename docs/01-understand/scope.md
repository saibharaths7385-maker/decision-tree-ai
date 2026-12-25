# Five-day release boundary

- **Must Have** — R01–R12. One local CLI, two committed snapshots, trusted external contract, optional event file, bounded JSON equality checks, path policy, regression comparison, Markdown report and reproducible release.
- **Should Have** — include supplied model, effort, duration and usage with source labels and unknown defaults. Match repeated failures by contract and check ID across saved reviews.
- **Could Have** — filterable local dashboard and additional declarative check types.
- **Excluded** — arbitrary test commands, general code correctness, live agent interception, cloud sync, hidden reasoning, automated repairs, inferred token costs and required paid services.

Proposed isolation is data-only. Read blobs via Git with external helpers disabled, no checkout, no repository imports and no shell interpolation. Approve the immutable contract and revisions for each run. Treat untrusted Git repositories as outside the supported boundary until hardened. A temporary folder alone cannot sandbox processes.
