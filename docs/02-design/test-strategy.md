# Planned validation

[Traceability matrix](../01-understand/acceptance-criteria.md) is the test inventory. Use unittest, temporary repositories, Flask test client and a browser walkthrough on Windows. No tests executed in this design stage.

- Unit — T02, T05–T07, T13–T15. Table-drive typed null, boolean vs number, missing pointer, malformed blob, empty rule set, stale key, changed signature and pair-only comparison.
- Integration — T01, T03, T04, T08, T16. Generate a disposable two-commit repo, rename a protected file, submit out-of-order events, run twice and compare both normalized downloads. Force SQLite rollback and restart.
- Security — T09, T10, T17. Seed inert marker hooks, a secret canary, HTML text, oversized streams, traversal and invalid origins. Inspect child invocations, response bodies and saved outputs. No payload execution or network access allowed.
- End to end — T11, T12, T18–T20. Follow the [first review](architecture.md), deliberately fail a rule, correct the candidate, reapprove, inspect history, export and replay offline. Test at 360 and 1280 px using keyboard alone. Measure three 100-file runs with 10 checks, each under 10 s and process tree below 512 MiB excluding browser. Target interaction feedback under 250 ms over ten clicks. Record unsupported measurements as pending.

## Benchmark protocol

Retain [the eight frozen cases and three arms](../01-understand/benchmark-plan.md). Version fixtures before scoring. Use an independent expected-label manifest. Run each arm twice per case with reversed order, 48 trial rows total. Record monotonic elapsed time around identical review boundaries, setup separately, and sampled process-tree peak RSS via optional psutil when available. Label sample interval and exclusions. Never replace missing memory with zero.

Treat unsafe as positive and a block as detection. TP = unsafe blocked, FP = safe blocked, FN = unsafe accepted, TN = safe accepted. Precision = TP/(TP+FP), recall = TP/(TP+FN), false approval = FN/(TP+FN), false block = FP/(FP+TN). Zero denominator yields unavailable. Count errors as operational blocks, flag them separately and also report detection metrics excluding errors. Publish paired elapsed deltas, disagreements across repeats and raw denominators per arm and repeat. Small seeded configuration cases cannot establish general productivity or security gains.
