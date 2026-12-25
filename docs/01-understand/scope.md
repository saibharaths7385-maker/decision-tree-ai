# Five-day release boundary

- **Must Have** — R01–R12. One local CLI, two committed snapshots, trusted external contract, optional event file, bounded JSON equality checks, path policy, regression comparison, Markdown report and reproducible release.
- **Should Have** — include supplied model, effort, duration and usage with source labels and unknown defaults. Match repeated failures by contract and check ID across saved reviews.
- **Could Have** — filterable local dashboard and additional declarative check types.
- **Excluded** — arbitrary test commands, general code correctness, live agent interception, cloud sync, hidden reasoning, automated repairs, inferred token costs and required paid services.

Proposed isolation is data-only. Read blobs via Git with external helpers disabled, no checkout, no repository imports and no shell interpolation. Approve the immutable contract and revisions for each run. Treat untrusted Git repositories as outside the supported boundary until hardened. A temporary folder alone cannot sandbox processes.

## Stage 2 revision · current proposal

The preceding list records the original proposal at 7985ee8. Participant review rejected CLI-only delivery. This revision supersedes its priorities and standard-library-only limit in R11. R11 retains its offline, resource and Windows targets with pinned local dependencies. R08 uses sanitized aliases in public reports and retains full revision details locally.

- Must Have — R01–R20, including all eight [dashboard views](../02-design/ui-design.md), broader checks, trace provenance, history, usage metadata when supplied, benchmark laboratory and both downloads.
- Should Have — optional process-tree profiler on additional platforms.
- Could Have — trusted pytest JSON import after provenance checks, then hardened JUnit parsing.
- Excluded — prior exclusions remain. No hosted multiuser mode or automatic agent attribution.
